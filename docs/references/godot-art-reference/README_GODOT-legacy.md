# Projeto R — Vadronia (Godot Engine 4.7.2)

RPG de Ação 2D Isométrico em Pixel Art medieval desenvolvido nativamente em **Godot 4** e **GDScript**.

---

## 🎮 Como Abrir e Jogar no Godot

1. Abra o **Godot 4.7.2** (`C:\Users\Marcos\Downloads\Godot_v4.7.2-stable_win64.exe`).
2. Clique no botão **Importar** (Import).
3. Selecione o arquivo `project.godot` localizado nesta pasta (`c:\Users\Marcos\Downloads\Agent Google`).
4. Clique em **Importar & Editar** (Import & Edit).
5. No Godot, aperte **F5** (ou o botão de Play no canto superior direito) para jogar!

---

## ⚔️ Controles

| Ação | Teclado / Mouse |
|---|---|
| **Movimento** | `W`, `A`, `S`, `D` ou `Setas` |
| **Ataque com Espada** | `Botão Esquerdo do Mouse` ou `J` |
| **Bloqueio / Parry** | `Botão Direito do Mouse` ou `Shift` *(Bloqueia dano. Se usado bem no instante do golpe, realiza Parry perfeito!)* |
| **Esquiva (Rolamento)** | `Barra de Espaço` ou `K` *(Concede frames de invulnerabilidade)* |
| **Interagir / Falar** | `E` *(Falar com o Guarda Cedric, tocar no Portal das Ruínas)* |
| **Crônica de Vadronia** | `C` *(Abre o menu com missões ativas, reputação e feitos)* |

---

## 🌲 Conteúdo Implementado

* **Perspectiva Isométrica 2:1**: Projeção com profundidade automática (Y-Sort).
* **Protagonista**: Animação em pixel art, espada com rastro de luz, escudo, cachecol azul de Vadronia, barras de Vida e Estamina.
* **Sistema de Combate**: Ataque em combo, esquiva com i-frames, defesa e parry com efeitos sonoros retro gerados dinamicamente.
* **Ciclo Dia e Noite**: Iluminação global atmosférica (amanhecer dourado, meio-dia, entardecer e noite).
* **Postes e Tochas**: Acendem automaticamente ao anoitecer com iluminação 2D (`PointLight2D`).
* **NPCs e Diálogo**: Guarda Cedric vigiando a ponte de Grünwald, com balão de interação e caixa de diálogo.
* **Inimigos com IA**: Lobos e Bandidos com cone de visão, percepção sonora, alertas (`!`) e golpes telegrafados.
* **Ruínas de Pedra-Muda**: Portal monolítico antigo com vórtice arcano pulsante a leste da floresta.
