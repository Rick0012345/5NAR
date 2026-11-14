# Cena em primeira pessoa — versão 2

Pedido: substituir o desenho simples por pixel art mais detalhada, principalmente no corpo, roupas e identidade dos personagens.

Abordagem: cenário frontal do consultório, câmera sentada atrás da mesa; cinco retratos recortados, sobrepostos à cadeira e atrás da camada da mesa. Perspectiva fixa, sem navegação 3D. Fontes da interface permanecem legíveis, sem simular pixels no texto. Casos, perguntas e decisões preservados.

Plano: preservar V1 em arquivos de referência; gerar cenário e cinco personagens com fundo transparente; integrar composição em scene.js e scene.css; servir apenas arquivos autorizados; verificar imagens, camada da mesa e enquadramento desktop/celular; percorrer cinco rodadas e testar teclado/reinício.

Arte: ferramenta nativa image_gen (host_image), sem API paga configurada. Imagens-fonte copiadas para assets/pixel-v2. Os prompts completos estão em prompts.json. Modelo e custo não fornecidos pela ferramenta. Acabamento pixel-art gerado em alta resolução; sem alegação de grade lógica uniforme ou animação quadro a quadro.

Personagens: Marina, cardigã lavanda e camiseta bordada; Roberto, camisa azul, cabelo grisalho e mão no peito; Lúcia, blusa terracota e cabelo preso; André, moletom verde e lenço; Helena, blusa floral e colete de tricô. A representação visual é ilustrativa e não substitui os dados do roteiro.

Movimento dos retratos não implementado nesta versão; priorizada qualidade da imagem estática e postura. Dublagem permanece fora desta alteração.

Reversão: app-v1.txt e style-v1.txt preservam a implementação anterior. Remover scene.css do index e restaurar app anterior recupera a apresentação antiga; os dados clínicos não foram alterados.
