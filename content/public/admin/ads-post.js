(() => {
  "use strict";
  const { CMS, createClass, h } = window;
  const storageKey = "cmyk:ads-post:pendente";
  const messages = {
    sending: "Solicitando a geração…",
    pending: "Aguardando confirmação da execução…",
    queued: "Pedido na fila de geração.",
    processing: "Pesquisando anúncios, selecionando o título e preparando o artigo…",
    draft: "Rascunho pronto para revisão.",
    empty: "A geração terminou sem um novo rascunho. Consulte a execução para ver o motivo.",
    failed: "A geração falhou. Confira a execução antes de repetir.",
    401: "Entre novamente para acessar a geração.",
    403: "A geração requer acesso editorial no site da escola.",
    409: "A geração manual está pausada nas configurações salvas.",
    429: "Muitas consultas. Aguarde um minuto e confira o andamento.",
    503: "A geração não está configurada ou o serviço de identidade está indisponível.",
  };

  function remember(id) {
    try {
      if (id) sessionStorage.setItem(storageKey, id);
      else sessionStorage.removeItem(storageKey);
    } catch { /* O andamento continua disponível enquanto a tela estiver aberta. */ }
  }

  CMS.registerWidget("adsRequestId", createClass({
    componentDidMount() {
      if (!this.props.value) this.props.onChange(crypto.randomUUID());
    },
    render() {
      return h("code", { style: { overflowWrap: "anywhere" } }, this.props.value || "Reservando identificador…");
    },
  }));

  CMS.registerWidget("adsPost", createClass({
    getInitialState() { return { busy: false }; },
    componentDidMount() {
      try { this.id = sessionStorage.getItem(storageKey); } catch { /* Armazenamento opcional. */ }
      if (this.id) this.check();
    },
    componentWillUnmount() {
      this.closed = true;
      clearTimeout(this.timer);
      this.request?.abort();
    },
    async check() {
      if (this.request || this.closed) return;
      const method = this.id ? "GET" : "POST";
      this.request = new AbortController();
      this.setState({ busy: true, state: "sending", url: null, slug: null });
      try {
        const token = await window.netlifyIdentity?.currentUser()?.jwt();
        if (!token) throw 401;
        if (!this.id) {
          this.id = crypto.randomUUID();
          remember(this.id);
        }
        const result = await fetch("/.netlify/functions/ads-post?id=" + encodeURIComponent(this.id), {
          method, signal: this.request.signal, redirect: "error", cache: "no-store",
          headers: { authorization: "Bearer " + token, "x-ads-post": "1" },
        });
        if (!result.ok) {
          if (method === "POST" && [401, 403, 409, 429, 503].includes(result.status)) {
            this.id = null;
            remember(null);
          }
          throw result.status;
        }
        const { state, slug, url } = await result.json();
        if (this.closed) return;
        const done = ["draft", "empty", "failed"].includes(state);
        if (done) {
          this.id = null;
          remember(null);
          this.attempts = 0;
        } else {
          this.attempts = (this.attempts || 0) + 1;
          if (this.attempts >= 45 || (state === "pending" && this.attempts > 6)) throw 504;
          this.timer = setTimeout(this.check, this.attempts < 4 ? 6000 : 15000);
        }
        this.setState({ state, busy: !done, slug, url });
      } catch (status) {
        if (!this.closed) this.setState({ busy: false, state: status });
      } finally {
        this.request = null;
      }
    },
    render() {
      const { busy, state, slug, url } = this.state;
      const buttonText = busy ? "Acompanhar geração" : this.id ? "Conferir andamento" : "Gerar post por anúncios agora";
      return h("div", { style: { padding: "12px" } },
        h("button", {
          type: "button", onClick: this.check, disabled: busy,
          style: { background: "#ffd400", color: "#151515", borderRadius: "5px", border: "1px solid #715c00",
            padding: "12px 16px", fontWeight: "bold", cursor: busy ? "wait" : "pointer" },
        }, buttonText),
        h("p", { role: "status", "aria-live": "polite" },
          state ? messages[state] || "Não foi possível confirmar o resultado. Confira o pedido antes de iniciar outro." : ""),
        slug && h("p", null, h("a", { href: "#/collections/post/entries/" + encodeURIComponent(slug) }, "Abrir rascunho")),
        url && h("p", null, h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, "Ver execução no GitHub")),
        this.id && !busy && h("button", {
          type: "button", onClick: () => {
            this.id = null;
            this.attempts = 0;
            remember(null);
            this.setState({ state: null });
          },
        }, "Parar de acompanhar sem cancelar a execução")
      );
    },
  }));
})();
