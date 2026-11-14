# Validação do movimento ambiente

No Chromium, o movimento apareceu nas duas folhagens e de forma mais discreta na cortina. Comparei capturas da mesma cena em 0, 3 e 7 segundos, com o retrato fixado para isolar o efeito novo. Entre 0 e 7 segundos, 3.577 pixels variaram acima do limiar na área amostrada da folhagem esquerda e 2.250 na direita. A amostra da cortina teve sete. As áreas amostradas do vaso direito, do armário abaixo da folhagem, da janela, da mesa e da paciente ficaram estáveis.

- Ao fazer uma pergunta, a cena manteve o mesmo elemento e o relógio do efeito avançou de 5,22 s para 5,32 s.
- Pausar pelo teclado, ativar movimento reduzido e simular aba oculta congelaram o relógio e removeram o filtro. Ao voltar, o efeito retomou.
- Em 390 px, a cena ficou sem rolagem horizontal. A fala de Marina tocou e a boca acompanhou a reprodução. A decisão interrompeu o áudio. O console ficou sem erros.

## Evidências

- [Cena em 0 s](../output/playwright/qa-ambiente-1440-t0.png), [3 s](../output/playwright/qa-ambiente-1440-t3.png) e [7 s](../output/playwright/qa-ambiente-1440-t7.png).
- [Cena em 390 px](../output/playwright/qa-ambiente-390.png)
- [Comparação de pixels](../output/playwright/qa-ambiente-pixels.txt)
- [Registro dos testes](../output/playwright/qa-ambiente-fluxo.txt)
