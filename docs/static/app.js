(function () {
  var WHATS = '5561995620101';
  function abrirWhats(msg, origem, codigo) {
    var a = document.createElement('a');
    a.href = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(msg);
    if (origem) a.setAttribute('data-origem', origem);
    if (codigo) a.setAttribute('data-codigo', codigo);
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  function num(txt) { return Number(String(txt).replace(/\D/g, '')) || 0; }
  function brl(v) { return 'R$ ' + Math.round(v).toLocaleString('pt-BR'); }

  // Busca com filtros (os filtros ficam no endereço da página, para o link filtrado poder ser enviado)
  var busca = document.querySelector('[data-busca]');
  if (busca) {
    var form = busca.querySelector('.filtros');
    var lista = busca.querySelector('[data-lista]');
    var cards = Array.prototype.slice.call(lista.querySelectorAll('.card'));
    var total = busca.querySelector('[data-total]');
    var vazio = busca.querySelector('[data-vazio]');
    var ordem = busca.querySelector('select[name="ordem"]');
    var codigo = busca.querySelector('[data-codigo-busca]');
    var regiaoFixa = form.querySelector('input[type="hidden"][name="regiao"]');
    var tipo = '';
    var pilulas = busca.querySelectorAll('.pilula[data-tipo]');
    var faixas = busca.querySelectorAll('.pilula[data-faixa]');
    var el = form.elements;
    // No celular os filtros começam fechados, para os imóveis aparecerem logo
    var caixaFiltros = busca.querySelector('[data-filtros]');
    if (caixaFiltros && window.matchMedia('(max-width: 720px)').matches) caixaFiltros.open = false;

    function norm(t) { return String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
    function marcarTipo(t) {
      tipo = t;
      pilulas.forEach(function (p) { p.setAttribute('aria-pressed', p.dataset.tipo === t ? 'true' : 'false'); });
    }
    function marcarFaixa() {
      var atual = (el.de.value || '0') + '-' + (el.ate.value || '0');
      faixas.forEach(function (p) { p.setAttribute('aria-pressed', p.dataset.faixa === atual ? 'true' : 'false'); });
    }
    // Valor que não está na lista (ex.: vindo do simulador) vira uma opção nova do campo
    function definir(sel, v) {
      if (!v) { sel.value = ''; return; }
      if (!Array.prototype.some.call(sel.options, function (o) { return o.value === v; })) {
        var o = document.createElement('option');
        o.value = v; o.textContent = brl(Number(v));
        sel.appendChild(o);
      }
      sel.value = v;
    }

    // Lê os filtros do endereço (busca da inicial, simulador ou link compartilhado)
    var q = new URLSearchParams(location.search);
    if (q.get('tipo')) marcarTipo(q.get('tipo'));
    definir(el.de, q.get('de'));
    definir(el.ate, q.get('ate'));
    if (q.get('quartos')) el.quartos.value = q.get('quartos');
    if (q.get('vagas')) el.vagas.value = q.get('vagas');
    el.doc.value = q.get('doc') || (q.get('esc') ? 'escriturado' : '');
    if (q.get('ordem')) ordem.value = q.get('ordem');
    if (q.get('codigo')) codigo.value = q.get('codigo');
    var regs = q.getAll('regiao');
    form.querySelectorAll('input[type="checkbox"][name="regiao"]').forEach(function (c) { c.checked = regs.indexOf(c.value) >= 0; });

    function salvarNoEndereco(marcadas) {
      var p = new URLSearchParams();
      if (codigo.value.trim()) p.set('codigo', codigo.value.trim().toUpperCase());
      if (tipo) p.set('tipo', tipo);
      if (!regiaoFixa) marcadas.forEach(function (m) { p.append('regiao', m); });
      ['de', 'ate', 'quartos', 'vagas', 'doc'].forEach(function (k) { if (el[k].value) p.set(k, el[k].value); });
      if (ordem.value !== 'recentes') p.set('ordem', ordem.value);
      var s = p.toString();
      history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash);
    }

    function aplicar() {
      var marcadas = [];
      form.querySelectorAll('input[name="regiao"]').forEach(function (c) {
        if (c.type === 'hidden' || c.checked) marcadas.push(c.value);
      });
      var de = num(el.de.value), ate = num(el.ate.value);
      var quartos = num(el.quartos.value), vagas = num(el.vagas.value);
      var doc = el.doc.value;
      var cod = norm(codigo.value);
      var n = 0;
      cards.forEach(function (c) {
        var d = c.dataset;
        var preco = Number(d.preco);
        // Faixa de preço em reais: imóveis em euro ou sem preço saem quando há faixa escolhida
        var precoOk = (!de && !ate) || (d.moeda === 'BRL' && preco > 0 && (!de || preco >= de) && (!ate || preco <= ate));
        // Com código digitado, vale só o código: o anúncio aparece mesmo com outros filtros marcados
        var ok = cod ? norm(d.codigo).indexOf(cod) >= 0 : ((!tipo || d.tipo === tipo) &&
          (!marcadas.length || marcadas.indexOf(d.regiao) >= 0) &&
          precoOk &&
          (!quartos || Number(d.quartos) >= quartos) &&
          (!vagas || Number(d.vagas) >= vagas) &&
          (!doc || d.doc === doc));
        c.hidden = !ok;
        if (ok) n++;
      });
      var o = ordem.value;
      cards.slice().sort(function (a, b) {
        if (o === 'menor') return (a.dataset.preco || Infinity) - (b.dataset.preco || Infinity);
        if (o === 'maior') return b.dataset.preco - a.dataset.preco;
        if (o === 'area') return b.dataset.area - a.dataset.area;
        return a.dataset.ordem - b.dataset.ordem;
      }).forEach(function (c) { lista.appendChild(c); });
      total.textContent = n;
      vazio.hidden = n > 0;
      marcarFaixa();
      salvarNoEndereco(marcadas);
    }

    pilulas.forEach(function (p) {
      p.addEventListener('click', function () { marcarTipo(p.dataset.tipo); aplicar(); });
    });
    faixas.forEach(function (p) {
      p.addEventListener('click', function () {
        var f = p.dataset.faixa.split('-');
        var ativa = p.getAttribute('aria-pressed') === 'true';
        definir(el.de, ativa || f[0] === '0' ? '' : f[0]);
        definir(el.ate, ativa || f[1] === '0' ? '' : f[1]);
        aplicar();
      });
    });
    busca.querySelector('[data-limpar]').addEventListener('click', function () {
      form.querySelectorAll('select').forEach(function (s) { s.value = ''; });
      form.querySelectorAll('input[type="checkbox"]').forEach(function (c) { c.checked = false; });
      codigo.value = '';
      marcarTipo('');
      aplicar();
    });
    form.addEventListener('change', aplicar);
    ordem.addEventListener('change', aplicar);
    codigo.addEventListener('input', aplicar);
    // Enter com um código que bate com um só imóvel abre o anúncio
    codigo.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var vis = cards.filter(function (c) { return !c.hidden; });
      if (vis.length === 1) location.href = vis[0].href;
    });
    aplicar();
  }

  // Simulador de financiamento (tabela Price, estimativa)
  var simBotao = document.getElementById('sim-botao');
  if (simBotao) {
    var renda = document.getElementById('sim-renda');
    var entrada = document.getElementById('sim-entrada');
    var saida = document.getElementById('sim-resultado');
    [renda, entrada].forEach(function (el) {
      el.addEventListener('input', function () {
        var v = num(el.value);
        el.value = v ? v.toLocaleString('pt-BR') : '';
      });
    });
    simBotao.addEventListener('click', function () {
      var parcela = num(renda.value) * 0.3;
      var i = Math.pow(1.11, 1 / 12) - 1;
      var meses = 420;
      var financiavel = parcela * (1 - Math.pow(1 + i, -meses)) / i;
      var ent = num(entrada.value);
      // Bancos financiam até cerca de 80% do valor do imóvel
      var preco = Math.min(financiavel + ent, ent / 0.2 || financiavel + ent);
      if (!parcela) { saida.hidden = false; saida.innerHTML = 'Informe a renda para simular.'; return; }
      saida.hidden = false;
      saida.innerHTML = '<span>Você pode buscar imóveis de até</span><strong>' + brl(preco) + '</strong>' +
        '<span class="nota">Parcela inicial de até ' + brl(parcela) + ' por mês. A aprovação final depende do banco.</span>' +
        '<div style="margin-top:12px"><a class="btn btn-areia" href="imoveis.html?ate=' + Math.round(preco) + '">Ver imóveis nessa faixa</a></div>';
    });
  }

  // Pedido de visita pelo WhatsApp
  var abrirVisita = document.querySelector('[data-abrir-visita]');
  var formVisita = document.querySelector('[data-visita]');
  if (abrirVisita && formVisita) {
    abrirVisita.addEventListener('click', function () {
      formVisita.hidden = false;
      abrirVisita.hidden = true;
      formVisita.elements.nome.focus();
    });
    formVisita.addEventListener('submit', function (e) {
      e.preventDefault();
      abrirWhats('Olá Fabrício, sou ' + formVisita.elements.nome.value + ' e quero agendar uma visita ao imóvel ' +
        formVisita.dataset.codigo + '. Melhor horário: ' + formVisita.elements.quando.value + '.', 'visita', formVisita.dataset.codigo);
    });
  }

  // Formulário de venda: envia para o e-mail (quando configurado) ou abre o WhatsApp com os dados
  var formAnuncie = document.querySelector('[data-anuncie]');
  if (formAnuncie) {
    var okAnuncie = document.querySelector('[data-anuncie-ok]');
    function confirmar() {
      formAnuncie.hidden = true;
      okAnuncie.hidden = false;
      okAnuncie.focus();
    }
    formAnuncie.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = formAnuncie.elements;
      var texto = 'Olá Fabrício, sou ' + f.nome.value + ' e quero vender meu imóvel.\n' +
        'Telefone: ' + f.telefone.value + (f.email.value ? '\nE-mail: ' + f.email.value : '') +
        '\nTipo: ' + f.tipo.value + '\nRegião: ' + f.regiao.value + '\nDocumento: ' + f.doc.value +
        (f.obs.value ? '\nSobre o imóvel: ' + f.obs.value : '');
      var envio = formAnuncie.getAttribute('data-envio');
      if (!envio) { abrirWhats(texto, 'anuncie'); confirmar(); return; }
      var botao = formAnuncie.querySelector('button[type="submit"]');
      botao.disabled = true; botao.textContent = 'Enviando...';
      fetch(envio, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: 'Site: quero vender meu imóvel (' + f.nome.value + ')', _template: 'table', _captcha: 'false',
          nome: f.nome.value, telefone: f.telefone.value, email: f.email.value, tipo: f.tipo.value,
          regiao: f.regiao.value, documento: f.doc.value, sobre: f.obs.value
        })
      }).then(function (r) {
        if (!r.ok) throw new Error('envio');
        return r.json().catch(function () { return {}; });
      }).then(function (j) {
        if (j && String(j.success) === 'false') throw new Error('envio');
        if (typeof gtag === 'function') gtag('event', 'formulario_venda', { pagina: location.pathname });
        confirmar();
      }).catch(function () {
        // Se o envio falhar, o lead não se perde: mostra o botão do WhatsApp com os dados já preenchidos.
        // (Abrir o WhatsApp sozinho aqui seria barrado pelo navegador, por não vir de um toque.)
        botao.disabled = false; botao.textContent = 'Tentar de novo';
        var aviso = formAnuncie.querySelector('[data-anuncie-erro]');
        if (!aviso) {
          aviso = document.createElement('p');
          aviso.className = 'aviso-erro';
          aviso.setAttribute('data-anuncie-erro', '');
          aviso.setAttribute('role', 'alert');
          botao.parentNode.insertBefore(aviso, botao.nextSibling);
        }
        aviso.innerHTML = 'Não consegui enviar agora. <a data-origem="anuncie" target="_blank" rel="noopener" href="https://wa.me/' + WHATS +
          '?text=' + encodeURIComponent(texto) + '">Toque aqui para mandar pelo WhatsApp</a>, com seus dados já preenchidos.';
      });
    });
  }

  // Aviso de imóvel novo em região sem anúncios
  var formAvise = document.querySelector('[data-avise]');
  if (formAvise) {
    formAvise.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = formAvise.elements;
      abrirWhats('Olá Fabrício, sou ' + f.nome.value + ' e quero ser avisado quando entrar um imóvel em ' +
        formAvise.dataset.regiao + '.\nTipo: ' + f.tipo.value + '\nValor: ' + f.ate.value, 'avise');
    });
  }

  // Esconde o WhatsApp flutuante enquanto os botões do topo da inicial estão na tela (não cobre o botão no celular)
  var heroBotoes = document.querySelector('.hero-botoes');
  if (heroBotoes && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      document.body.classList.toggle('hero-visivel', e[0].isIntersecting);
    }).observe(heroBotoes);
  }

  // Menu do celular
  var menuBotao = document.querySelector('[data-menu]');
  if (menuBotao) {
    var topo = menuBotao.closest('.topo');
    menuBotao.addEventListener('click', function () {
      var aberto = topo.classList.toggle('aberto');
      menuBotao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
  }

  // Galeria: todas as fotos
  var janela = document.querySelector('[data-fotos]');
  if (janela && janela.showModal) {
    document.querySelectorAll('[data-abrir-fotos], .galeria img').forEach(function (b) {
      b.addEventListener('click', function () { janela.showModal(); });
    });
    janela.querySelector('[data-fechar-fotos]').addEventListener('click', function () { janela.close(); });
    janela.addEventListener('click', function (e) { if (e.target === janela) janela.close(); });
  }
})();
