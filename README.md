# MDL – atualizações

Este repositório só guarda o que o app instalado precisa para se atualizar. O código-fonte fica no
repositório privado do projeto e os dados pessoais ficam só no iPhone.

- `version.json`: escrito pelo CI a cada build. O app compara `build` com o próprio número de build e,
  se for maior, mostra o card "Atualização disponível" na tela Hoje.
- `config.json`: ajustes que valem sem instalar IPA novo. Edite direto aqui no GitHub:
  - `notice`: texto curto exibido num card em Hoje (use `null` para nenhum).
  - `disabled`: funções desligadas temporariamente. Hoje suporta `"experiencia"` (Registrar experiência).
- Releases `bN`: os IPAs (`MDL-Scarlet.ipa` para Scarlet/ESign/Feather e `MDL-sem-assinatura.ipa`).
  O CI mantém só as 5 mais recentes.

Para marcar uma atualização como obrigatória (o card não pode ser adiado), inclua `[obrigatória]` na
mensagem do commit do projeto.
