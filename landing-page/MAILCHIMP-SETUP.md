# Formulários de contato

Os formulários enviam nome, e-mail e mensagem para o formulário `contato` do Netlify, declarado em `public/__forms.html`. A equipe pode habilitar a detecção de formulários e definir as notificações de novas mensagens no painel do site. [Configuração do Netlify Forms](https://docs.netlify.com/manage/forms/setup/)

A página `/contatos` e a seção de contato da página inicial também aceitam um serviço de e-mail configurado em `NEXT_PUBLIC_NETLIFY_FUNCTION_URL`. Esse endereço deve estar na mesma origem do site e aceitar os três campos em um POST JSON. Como o navegador recebe essa variável, configure somente um endereço público. As credenciais de envio pertencem ao serviço.

O formulário de contato deixou de fazer inscrição automática no Mailchimp. A enquete tem um campo de e-mail opcional e registra sua própria resposta no formulário `poll-feedback`.
