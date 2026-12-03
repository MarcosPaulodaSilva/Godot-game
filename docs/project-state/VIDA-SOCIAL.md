# Vida social em Grünwald e Vadronia

Na 0.6.1, os moradores têm voz própria e mudam o que dizem conforme o trabalho, a chuva, a confiança e os acontecimentos da campanha. A conversa principal fica na abertura. **Outros assuntos** reúne notícias, encaminhamentos, serviços, favores e pedidos de ajuda. A resposta sobre Nicasia tem espaço próprio. Ao entardecer, moradores próximos podem conversar sobre a ronda, as reservas ou a travessia.

## Compromissos e reputação

- Eliza, Henning e Rikard oferecem entregas com ponto de coleta, destinatário e pagamento. Prometer uma entrega coloca os pontos no mapa. Cumprir no prazo dá fama. Virar o dia com a entrega prometida registra uma pendência. Entregar depois quita a pendência e paga pelo trabalho.
- Retirar um tônico da reserva da estalagem ou do mercado avisa a perda de dois pontos antes da escolha. O responsável passa a desconfiar. Devolver uma unidade ou pagar a reposição acerta o prejuízo.
- Deixar uma necessidade urgente sem resposta após aceitá-la gera uma conversa de reparação com a pessoa afetada. Pedidos que o jogador apenas consultou não geram penalidade.
- A reputação é regional. Ela altera preços e o tom das conversas. A relação individual também pesa nos favores. A abertura de um capítulo já conquistado continua registrada, e o histórico mostra as causas de cada mudança.

## Rotinas e testes

Os deslocamentos seguem a colisão do mapa. Brunna leva as contas à estalagem, Eliza chega à praça com a colheita e os moradores mudam de posto ou trabalham sob cobertura na chuva. No castelo, Henry, Julian, Kian, Beatrice e Nicasia têm rotinas e visões próprias.

Os testes verificam alcance dos destinos, falas reativas, problemas independentes entre as duas regiões, perda e recuperação de reputação, preços, persistência e compensação sem pagamento repetido. Há também uma jornada automatizada pelos três capítulos. A apresentação e a leitura com uma pessoa jogando permanecem para a etapa visual.

Arquivos principais em motor/game/. `data/social.json` guarda as falas contextuais, `social.js` aplica reputação e compromissos, `regions.js` define os pontos de trabalho e `residents.js` executa as rotinas. As regras de diálogo e disposição foram comparadas com as referências abertas do [OpenMW](https://github.com/OpenMW/openmw/blob/master/apps/openmw/mwdialogue/dialoguemanagerimp.cpp) e do [Flare](https://github.com/flareteam/flare-engine/wiki/Attribute-Reference).

## Vínculos na 0.6.2

Nicasia vai à margem depois que a investigação começa. Ela confere os relatos com o protagonista antes de a obra ser encomendada. No Arquivo, o jogador decide com ela como tratar a identificação de testemunhas. Beatrice responde à regra escolhida. A resposta pessoal pode ser adiada. Após o casamento, Nicasia tem uma visita opcional à travessia.

Konrad muda a conversa conforme está acompanhando, esperando ou no posto. Ele evita iniciar confrontos distantes, pode receber a retaliação de inimigos e aceita um Tônico Rubro quando está ferido. Em caso de queda, deixa o grupo para se recuperar e retoma o posto ao amanhecer. O estado fica no save. Para o comportamento de defesa do companheiro, foi consultada a [referência do OpenMW](https://github.com/OpenMW/openmw/blob/master/files/lang/launcher_en.ts).
