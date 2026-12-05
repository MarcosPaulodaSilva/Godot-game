"""Gera a máscara de colisão de Grünwald e Vadronia sobre as pinturas.

Vadronia (desde a 0.10.20) é traçada só à mão: o chão começa livre e os
contornos de `ajustes.json` marcam prédios, muralhas, árvores e objetos.
Em Grünwald:
1. Um classificador (floresta aleatória sobre cor e textura local) separa chão
   de objetos, treinado com as amostras de `rotulos.json`.
2. Os ajustes manuais de `ajustes.json` corrigem portões, pontes, corredores e
   peças pequenas.
3. Bolsões de chão sem ligação com a área principal viram sólidos.

Saída: docs/arte/novos-mapas/colisao/<zona>-mascara.png (branco = bloqueia).
Requer Python 3 com numpy, scipy, scikit-learn, opencv-python e Pillow.
Uso: python tools/colisao/gerar_mascara.py [village|city] [--sem-classificador]
"""
import json, sys, pathlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

root=pathlib.Path(__file__).resolve().parents[2]
here=pathlib.Path(__file__).resolve().parent
paintings={'village':root/'docs/arte/novos-mapas/village.png','city':root/'docs/arte/novos-mapas/city.png'}
out_dir=root/'docs/arte/novos-mapas/colisao'
# Raio do corpo do jogador (7 px do mundo) convertido para pixels da pintura.
scales={'village':.75,'city':.6}
starts={'village':(727,531),'city':(962,850)}
# Zonas traçadas só com os contornos de ajustes.json.
hand_traced={'city'}

def classify(zone):
    import cv2
    from sklearn.ensemble import RandomForestClassifier
    img=np.array(Image.open(paintings[zone]).convert('RGB'))
    H,W,_=img.shape
    lab=cv2.cvtColor(img,cv2.COLOR_RGB2LAB).astype(np.float32)
    hsv=cv2.cvtColor(img,cv2.COLOR_RGB2HSV).astype(np.float32)
    feats=[lab[...,i] for i in range(3)]+[hsv[...,1],hsv[...,2]]
    for k in (5,11,21,35):
        for i in range(3):
            m=cv2.blur(lab[...,i],(k,k)); s=np.sqrt(np.maximum(cv2.blur(lab[...,i]**2,(k,k))-m*m,0))
            feats+=[m,s]
    gray=lab[...,0]
    g=np.hypot(cv2.Sobel(gray,cv2.CV_32F,1,0),cv2.Sobel(gray,cv2.CV_32F,0,1))
    for k in (5,11,21): feats.append(cv2.blur(g,(k,k)))
    for k in (7,15): feats.append(cv2.erode(gray,np.ones((k,k))))
    F=np.stack(feats,-1).reshape(-1,len(feats))
    labels=json.load(open(here/'rotulos.json'))[zone]
    rng=np.random.default_rng(1)
    def samples(boxes,n):
        mask=np.zeros((H,W),bool)
        for x0,y0,x1,y1 in boxes: mask[y0:y1,x0:x1]=True
        idx=np.flatnonzero(mask.ravel())
        return rng.choice(idx,min(n,len(idx)),replace=False)
    # A segunda fonte de amostras é o traçado da versão 0.10.3, longe das bordas.
    prev=here/f'{zone}-tracado-anterior.png'
    gi=[samples(labels['ground'],30000)]; si=[samples(labels['solid'],30000)]
    if prev.exists():
        old=np.array(Image.open(prev))>0
        Lb=cv2.blur(lab[...,0],(21,21)); canopy=(Lb<120)&(cv2.blur(lab[...,1],(21,21))<122)
        for mask,bucket in ((ndi.binary_erosion(~old,iterations=10)&~canopy,gi),(ndi.binary_erosion(old,iterations=8),si)):
            idx=np.flatnonzero(mask.ravel()); bucket.append(rng.choice(idx,min(50000,len(idx)),replace=False))
    gi=np.concatenate(gi); si=np.concatenate(si)
    clf=RandomForestClassifier(n_estimators=80,max_depth=20,n_jobs=2,random_state=0)
    clf.fit(np.concatenate([F[gi],F[si]]),np.concatenate([np.zeros(len(gi)),np.ones(len(si))]))
    p=clf.predict_proba(F)[:,1].reshape(H,W)
    m=ndi.gaussian_filter(p,1.2)>.5
    m=ndi.binary_opening(m,iterations=2); m=ndi.binary_closing(m,iterations=3)
    lab_,n=ndi.label(m); sizes=ndi.sum(m,lab_,range(1,n+1))
    m=np.isin(lab_,np.flatnonzero(sizes>=60)+1)
    return m

def apply_adjustments(zone,m):
    H,W=m.shape
    for op,kind,shape,*rest in json.load(open(here/'ajustes.json'))[zone]:
        layer=Image.new('L',(W,H),0); d=ImageDraw.Draw(layer)
        if kind=='rect': d.rectangle([shape[0],shape[1],shape[2]-1,shape[3]-1],fill=255)
        elif kind=='poly': d.polygon([tuple(p) for p in shape],fill=255)
        elif kind=='line':
            width=rest[0]
            d.line([tuple(p) for p in shape],fill=255,width=int(width),joint='curve')
            for x,y in shape: d.ellipse([x-width/2,y-width/2,x+width/2,y+width/2],fill=255)
        sel=np.array(layer)>0
        m[sel]=(op=='solid')
    return m

# Margem de jogo: sólidos grandes perdem alguns pixels de borda para que ruas
# pintadas com a largura exata do corpo continuem transitáveis. Objetos pequenos
# (postes, lampiões, barris) ficam intactos.
margins={'village':0,'city':0}

def apply_margin(zone,m):
    k=margins[zone]
    if not k: return m
    lab,n=ndi.label(m); sizes=ndi.sum(m,lab,range(1,n+1))
    small=np.isin(lab,np.flatnonzero(sizes<900)+1)
    return ndi.binary_erosion(m,structure=disk(k),border_value=1)|small

def close_pockets(zone,m):
    # O corpo precisa caber: pixels livres a menos de um raio de um sólido não
    # servem de centro. Bolsões sem ligação com a chegada viram sólidos.
    r=7/scales[zone]
    free=~ndi.binary_dilation(m,structure=disk(r))
    lab,n=ndi.label(free)
    x,y=starts[zone]
    main=lab[y,x]
    if not main: raise SystemExit(f'{zone}: a chegada está bloqueada')
    reach=ndi.binary_dilation(lab==main,structure=disk(r))
    pockets=~m & ~reach
    out=m|pockets
    return out,int(pockets.sum())

def export_rects(zone,m):
    # Faixas horizontais de 1 px fundidas na vertical: o motor recebe o mesmo
    # contorno da máscara, em pixels da pintura.
    H,W=m.shape; rects=[]; open_={}
    for y in range(H):
        d=np.diff(np.concatenate([[0],m[y].astype(np.int8),[0]]))
        cur={}
        for s,e in zip(np.flatnonzero(d==1),np.flatnonzero(d==-1)):
            k=(int(s),int(e))
            r=open_.get(k)
            if r: r[3]+=1
            else: r=[k[0],y,k[1]-k[0],1]; rects.append(r)
            cur[k]=r
        open_=cur
    path=root/f'motor/game/data/colisao-{zone}.json'
    path.write_text(json.dumps({'fonte':[W,H],'retangulos':rects},separators=(',',':')))
    return len(rects)

def review(zone,m,pocket_mask):
    """Malha de revisão: vermelho é contorno traçado, azul é bolsão fechado, amarelo é a
    borda do chão e ciano marca os pontos exportados por pontos.mjs."""
    paint=np.array(Image.open(paintings[zone]).convert('RGB')).astype(float)
    traced=m & ~pocket_mask
    paint[traced]=paint[traced]*.55+np.array([255,40,40])*.45
    paint[pocket_mask]=paint[pocket_mask]*.55+np.array([60,80,255])*.45
    edge=m ^ ndi.binary_erosion(m,structure=disk(1))
    paint[edge]=[255,235,60]
    out=Image.fromarray(paint.astype(np.uint8))
    points=here/'pontos.json'
    if points.exists():
        from PIL import ImageDraw
        draw=ImageDraw.Draw(out)
        for _,(x,y) in json.loads(points.read_text())[zone]:
            draw.ellipse([x-3,y-3,x+3,y+3],fill=(80,235,235),outline=(20,40,40))
    out.save(out_dir/f'{zone}-malha.jpg',quality=88)

def disk(r):
    k=int(np.ceil(r)); y,x=np.ogrid[-k:k+1,-k:k+1]
    return x*x+y*y<=r*r

if __name__=='__main__':
    zones=[a for a in sys.argv[1:] if not a.startswith('--')] or ['village','city']
    out_dir.mkdir(parents=True,exist_ok=True)
    for zone in zones:
        base=here/f'{zone}-classificada.png'
        if zone in hand_traced:
            H,W=np.array(Image.open(paintings[zone])).shape[:2]
            m=np.zeros((H,W),bool)
        elif '--sem-classificador' in sys.argv and base.exists():
            m=np.array(Image.open(base))>0
        else:
            m=classify(zone)
            Image.fromarray((m*255).astype(np.uint8)).save(base)
        m=apply_margin(zone,m)
        m=apply_adjustments(zone,m)
        traced=m.copy()
        m,pockets=close_pockets(zone,m)
        pocket_mask=m & ~traced
        # Arredonda degraus de 1–2 px nas bordas: o corpo desliza sem travar
        # em quinas que não aparecem na pintura.
        m=ndi.binary_closing(ndi.binary_opening(m,structure=disk(1.5)),structure=disk(1.5),border_value=1)
        Image.fromarray((m*255).astype(np.uint8)).save(out_dir/f'{zone}-mascara.png')
        review(zone,m,pocket_mask)
        n=export_rects(zone,m)
        print(zone,'sólido',round(m.mean()*100,1),'%  bolsões fechados',pockets,'px  retângulos',n)
