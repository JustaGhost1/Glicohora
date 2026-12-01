document.addEventListener('DOMContentLoaded', () => {
  // =========================================================
  // 1. ARMAZENAMENTO LOCAL E PROTOCOLO PADRÃO EDITÁVEL
  // =========================================================
  const CHAVE_STORAGE = 'glicohora_contas_privadas_v3';

  const protocoloInicial = {
    lantusBase: 15,            // Lantus — Dose Habitual em Jejum (UI)
    humalogCafe: 4,            // Humalog — Dose Habitual Café da Manhã / Jejum (UI)
    humalogAlmoco: 6,          // Humalog — Dose Habitual Antes do Almoço (UI)
    humalogJantar: 6,          // Humalog — Dose Habitual Antes do Jantar (UI)
    humalogAntesCafe: 4,       // Antes das Refeições: Humalog — Antes do Café da Manhã (UI)
    humalogAntesAlmoco: 6,     // Antes das Refeições: Humalog — Antes do Almoço (UI)
    humalogAntesJantar: 6,     // Antes das Refeições: Humalog — Antes do Jantar (UI)
    diasSequencia: 3,          // 3 a 4 dias sequenciados
    aumentoLantusSeq: 1        // +1 UI ou +2 UI na Lantus após sequência > 200
  };

  const estadoInicial = {
    sessaoAtualId: null,
    tamanhoFonte: 18,
    usuarios: {}
  };

  let estado = carregarEstado();
  estado.sessaoAtualId = null;

  function carregarEstado() {
    try {
      const salvo = localStorage.getItem(CHAVE_STORAGE);
      return salvo ? JSON.parse(salvo) : structuredClone(estadoInicial);
    } catch {
      return structuredClone(estadoInicial);
    }
  }

  function salvarEstado() {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
  }

  function getUsuarioLogado() {
    if (!estado.sessaoAtualId) return null;
    const usuario = estado.usuarios[estado.sessaoAtualId] || null;
    if (!usuario) return null;

    if (!usuario.protocolo) {
      usuario.protocolo = structuredClone(protocoloInicial);
    } else {
      usuario.protocolo = {
        ...structuredClone(protocoloInicial),
        ...usuario.protocolo
      };
    }
    if (!Array.isArray(usuario.regrasExtras)) {
      usuario.regrasExtras = [];
    }
    if (!Array.isArray(usuario.historico)) {
      usuario.historico = [];
    }
    return usuario;
  }

  function normalizarNome(nome) {
    return nome.trim().toLowerCase();
  }

  function formatarUI(valor) {
    const num = Number(valor);
    if (Number.isNaN(num)) return String(valor);
    return Number.isInteger(num) ? `${num} UI` : `${num.toFixed(1).replace('.', ',')} UI`;
  }

  function formatarDataBR(dataISO) {
    if (!dataISO) return '--/--/----';
    return dataISO.split('-').reverse().join('/');
  }

  function obterDataAnteriorISO(dataISO) {
    const [ano, mes, dia] = dataISO.split('-').map(Number);
    const dt = new Date(ano, mes - 1, dia);
    dt.setDate(dt.getDate() - 1);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // =========================================================
  // 2. SISTEMA DE LOGIN, CADASTRO E LOGOUT
  // =========================================================
  const telaAutenticacao = document.getElementById('tela-autenticacao');
  const appPrincipal = document.getElementById('app-principal');
  const abaEntrar = document.getElementById('aba-entrar');
  const abaCadastrar = document.getElementById('aba-cadastrar');
  const cardLogin = document.getElementById('card-login');
  const cardCadastro = document.getElementById('card-cadastro');
  const mensagemAuth = document.getElementById('mensagem-auth');

  const formLogin = document.getElementById('form-login');
  const formCadastro = document.getElementById('form-cadastro');
  const btnSair = document.getElementById('btn-sair');

  function exibirErroAuth(texto) {
    mensagemAuth.textContent = texto;
    mensagemAuth.hidden = false;
  }

  function limparErroAuth() {
    mensagemAuth.hidden = true;
    mensagemAuth.textContent = '';
  }

  abaEntrar.addEventListener('click', () => {
    abaEntrar.classList.add('ativa');
    abaEntrar.setAttribute('aria-selected', 'true');
    abaCadastrar.classList.remove('ativa');
    abaCadastrar.setAttribute('aria-selected', 'false');
    cardLogin.hidden = false;
    cardCadastro.hidden = true;
    limparErroAuth();
  });

  abaCadastrar.addEventListener('click', () => {
    abaCadastrar.classList.add('ativa');
    abaCadastrar.setAttribute('aria-selected', 'true');
    abaEntrar.classList.remove('ativa');
    abaEntrar.setAttribute('aria-selected', 'false');
    cardCadastro.hidden = false;
    cardLogin.hidden = true;
    limparErroAuth();
  });

  document.querySelectorAll('.btn-mostrar-senha').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inputAlvo = document.getElementById(btn.dataset.alvo);
      const mostrando = inputAlvo.type === 'text';
      inputAlvo.type = mostrando ? 'password' : 'text';
      btn.textContent = mostrando ? 'Mostrar' : 'Ocultar';
    });
  });

  formCadastro.addEventListener('submit', (e) => {
    e.preventDefault();
    limparErroAuth();

    const nomeDigitado = document.getElementById('cad-nome').value.trim();
    const senhaDigitada = document.getElementById('cad-senha').value;
    const perfilInicial = document.getElementById('cad-perfil').value;

    if (nomeDigitado.length < 2) {
      exibirErroAuth('Por favor, digite seu nome.');
      return;
    }

    if (senhaDigitada.length < 4) {
      exibirErroAuth('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    const jaExiste = Object.values(estado.usuarios).some(
      (u) => normalizarNome(u.nome) === normalizarNome(nomeDigitado)
    );

    if (jaExiste) {
      exibirErroAuth('Já existe uma conta cadastrada com esse nome. Clique em "Entrar na Minha Conta".');
      return;
    }

    const novoId = 'paciente_' + Date.now();
    estado.usuarios[novoId] = {
      nome: nomeDigitado,
      senha: senhaDigitada,
      perfil: perfilInicial,
      protocolo: structuredClone(protocoloInicial),
      regrasExtras: [],
      historico: []
    };

    estado.sessaoAtualId = novoId;
    salvarEstado();
    formCadastro.reset();
    verificarAutenticacao();
    mostrarAviso(`Bem-vindo(a), ${nomeDigitado}! Sua tabela dinâmica de Lantus e Humalog está pronta.`);
  });

  formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    limparErroAuth();

    const nomeDigitado = document.getElementById('login-nome').value.trim();
    const senhaDigitada = document.getElementById('login-senha').value;

    const entradaEncontrada = Object.entries(estado.usuarios).find(
      ([, u]) => normalizarNome(u.nome) === normalizarNome(nomeDigitado) && u.senha === senhaDigitada
    );

    if (!entradaEncontrada) {
      exibirErroAuth('Nome ou senha incorretos. Verifique os dados ou crie uma conta.');
      return;
    }

    estado.sessaoAtualId = entradaEncontrada[0];
    salvarEstado();
    formLogin.reset();
    verificarAutenticacao();
  });

  btnSair.addEventListener('click', () => {
    estado.sessaoAtualId = null;
    salvarEstado();
    document.getElementById('input-glicemia').value = '';
    atualizarPreviaResultado();
    verificarAutenticacao();
  });

  function verificarAutenticacao() {
    const usuario = getUsuarioLogado();

    if (!usuario) {
      telaAutenticacao.hidden = false;
      appPrincipal.hidden = true;
      return;
    }

    telaAutenticacao.hidden = true;
    appPrincipal.hidden = false;
    document.getElementById('nome-usuario-logado').textContent = usuario.nome;
    preencherDataHoraAtuais();
    atualizarInterface();
    atualizarPreviaResultado();
  }

  // =========================================================
  // 3. MENU MOBILE, NAVEGAÇÃO E ACESSIBILIDADE
  // =========================================================
  const btnMenuMobile = document.getElementById('btn-menu-mobile');
  const menuPrincipal = document.getElementById('menu-principal');
  const botoesNav = document.querySelectorAll('.link-nav');
  const secoes = document.querySelectorAll('main > section');

  btnMenuMobile.addEventListener('click', () => {
    const aberto = menuPrincipal.classList.toggle('menu-aberto');
    btnMenuMobile.setAttribute('aria-expanded', String(aberto));
  });

  botoesNav.forEach((botao) => {
    botao.addEventListener('click', () => {
      const idAlvo = botao.dataset.secao;

      botoesNav.forEach((b) => b.classList.remove('ativo'));
      botao.classList.add('ativo');

      secoes.forEach((secao) => {
        secao.hidden = secao.id !== idAlvo;
      });

      menuPrincipal.classList.remove('menu-aberto');
      btnMenuMobile.setAttribute('aria-expanded', 'false');

      atualizarInterface();
      if (idAlvo === 'secao-medir') {
        atualizarPreviaResultado();
      }
    });
  });

  const btnAumentarFonte = document.getElementById('btn-aumentar-fonte');
  const tamanhos = [18, 21, 24];

  function aplicarTamanhoFonte() {
    document.documentElement.style.setProperty('--tamanho-base', `${estado.tamanhoFonte}px`);
  }

  btnAumentarFonte.addEventListener('click', () => {
    const idxAtual = tamanhos.indexOf(estado.tamanhoFonte);
    estado.tamanhoFonte = tamanhos[(idxAtual + 1) % tamanhos.length];
    aplicarTamanhoFonte();
    salvarEstado();
    mostrarAviso(`Tamanho da letra ajustado para ${estado.tamanhoFonte}px.`);
  });

  // =========================================================
  // 4. MOTOR DE INTELIGÊNCIA DO HISTÓRICO (LANTUS E HUMALOG)
  // =========================================================
  function obterRegistrosOrdenados(usuario) {
    return [...(usuario.historico || [])].sort((a, b) => {
      const chaveA = `${a.data}T${a.hora || '00:00'}`;
      const chaveB = `${b.data}T${b.hora || '00:00'}`;
      return chaveB.localeCompare(chaveA);
    });
  }

  function contarDiasConsecutivosAcima(usuario, momentosAlvo, limiteGlicemia, dataReferenciaISO) {
    const ordenados = obterRegistrosOrdenados(usuario);
    const mapaPorDia = new Map();

    ordenados.forEach((reg) => {
      if (momentosAlvo.includes(reg.momento) && reg.data <= dataReferenciaISO) {
        const atual = mapaPorDia.get(reg.data) ?? -1;
        if (reg.glicemia > atual) {
          mapaPorDia.set(reg.data, reg.glicemia);
        }
      }
    });

    const diasOrdenados = Array.from(mapaPorDia.keys()).sort((a, b) => b.localeCompare(a));
    let contagem = 0;
    const diasEnvolvidos = [];

    for (const dia of diasOrdenados) {
      if (mapaPorDia.get(dia) > limiteGlicemia) {
        contagem++;
        diasEnvolvidos.push(`${formatarDataBR(dia)} (${mapaPorDia.get(dia)} mg/dL)`);
      } else {
        break;
      }
    }

    return { contagem, diasEnvolvidos };
  }

  function analisarHistoricoCompleto(usuario, dataAtualISO) {
    const prot = usuario.protocolo;
    const metaDias = Number(prot.diasSequencia) || 3;
    const alertas = [];

    // 1. Lantus: Jejum, Noite, Madrugada > 200 por 3 a 4 dias sequenciados
    const seqLantus = contarDiasConsecutivosAcima(
      usuario,
      ['Jejum (Ao acordar)', 'Noite', 'Madrugada'],
      200,
      dataAtualISO
    );

    if (seqLantus.contagem >= metaDias) {
      alertas.push({
        tipo: 'lantus-alta',
        mensagem: `Lantus (Jejum/Noite/Madrugada): ${seqLantus.contagem} dias seguidos acima de 200 mg/dL [${seqLantus.diasEnvolvidos.join(', ')}]. Recomenda-se aumentar +1 UI ou +2 UI na Lantus do jejum seguinte.`,
        contagem: seqLantus.contagem
      });
    }

    // 2. Humalog: Jejum ou 2h após Café, Almoço ou Jantar > 150 por 3 a 4 dias sequenciados
    const gruposHumalog = [
      { nome: 'Jejum / Café da Manhã', momentos: ['Jejum (Ao acordar)', '2h após Café da Manhã'], refeicaoAlvo: 'Café da Manhã' },
      { nome: '2h após Almoço', momentos: ['2h após Almoço'], refeicaoAlvo: 'Almoço' },
      { nome: '2h após Jantar', momentos: ['2h após Jantar'], refeicaoAlvo: 'Jantar' }
    ];

    gruposHumalog.forEach((grupo) => {
      const seq = contarDiasConsecutivosAcima(usuario, grupo.momentos, 150, dataAtualISO);
      if (seq.contagem >= metaDias) {
        alertas.push({
          tipo: 'humalog-alta',
          refeicaoAlvo: grupo.refeicaoAlvo,
          mensagem: `Humalog (${grupo.nome}): ${seq.contagem} dias seguidos acima de 150 mg/dL [${seq.diasEnvolvidos.join(', ')}]. Aumentar +1 UI de Humalog na refeição (${grupo.refeicaoAlvo}) do dia seguinte.`,
          contagem: seq.contagem
        });
      }
    });

    // 3. Humalog: 2h após refeições ≤ 100 mg/dL (reduz -1 UI na refeição do dia seguinte)
    const ontemISO = obterDataAnteriorISO(dataAtualISO);
    const ordenados = obterRegistrosOrdenados(usuario);
    const posRefeicaoBaixa = ordenados.filter(
      (r) =>
        (r.data === ontemISO || r.data === dataAtualISO) &&
        r.momento.startsWith('2h após') &&
        r.glicemia <= 100
    );

    posRefeicaoBaixa.forEach((reg) => {
      const nomeRef = reg.momento.replace('2h após ', '');
      alertas.push({
        tipo: 'humalog-baixa-ontem',
        refeicaoAlvo: nomeRef,
        dataRegistro: reg.data,
        mensagem: `Humalog (${reg.momento}): glicemia de ${reg.glicemia} mg/dL (≤ 100) em ${formatarDataBR(reg.data)}. Reduzir -1 UI na dose de Humalog (${nomeRef}) no dia seguinte.`
      });
    });

    return {
      alertas,
      seqLantus,
      gruposHumalog
    };
  }

  // =========================================================
  // 5. CÁLCULO DA DOSE (PROTOCOLO LANTUS + HUMALOG E PERFIS)
  // =========================================================
  function obterDoseHumalogAntesRefeicao(prot, refeicaoNome) {
    if (refeicaoNome.includes('Café')) {
      return Number(prot.humalogAntesCafe ?? prot.humalogCafe);
    }
    if (refeicaoNome.includes('Almoço')) {
      return Number(prot.humalogAntesAlmoco ?? prot.humalogAlmoco);
    }
    return Number(prot.humalogAntesJantar ?? prot.humalogJantar);
  }

  function calcularProtocoloPersonalizado(glicemia, momento, situacaoRefeicao, dataISO, usuario) {
    const prot = usuario.protocolo;
    const analise = analisarHistoricoCompleto(usuario, dataISO);
    const detalhes = [];
    let ajusteRapido = null;

    // CASO A: JEJUM (AO ACORDAR) -> Aplica Lantus (15 UI base) + verifica histórico Humalog
    if (momento === 'Jejum (Ao acordar)') {
      let doseLantus = Number(prot.lantusBase);
      let ajusteLantus = 0;

      if (glicemia <= 80) {
        ajusteLantus = -4;
        doseLantus = Math.max(0, doseLantus - 4);
        detalhes.push(`Regra Jejum ≤ 80 mg/dL: diminuir 4 UI da Lantus (${prot.lantusBase} UI - 4 UI = ${doseLantus} UI).`);
      } else if (glicemia <= 100) {
        ajusteLantus = -2;
        doseLantus = Math.max(0, doseLantus - 2);
        detalhes.push(`Regra Jejum ≤ 100 mg/dL: diminuir 2 UI da Lantus (${prot.lantusBase} UI - 2 UI = ${doseLantus} UI).`);
      } else {
        detalhes.push(`Dose habitual de Lantus em Jejum: ${formatarUI(prot.lantusBase)}.`);
      }

      if (analise.seqLantus.contagem >= Number(prot.diasSequencia)) {
        detalhes.push(`Histórico: ${analise.seqLantus.contagem} dias seguidos acima de 200 mg/dL. Orientação: aumentar +1 UI ou +2 UI na Lantus.`);
        if (ajusteLantus === 0) {
          ajusteRapido = {
            texto: `Você teve ${analise.seqLantus.contagem} dias seguidos > 200 mg/dL. Deseja atualizar sua Lantus base de ${prot.lantusBase} UI?`,
            opcoes: [
              { label: `Atualizar Lantus para ${prot.lantusBase + 1} UI (+1 UI)`, campo: 'lantusBase', novoValor: prot.lantusBase + 1 },
              { label: `Atualizar Lantus para ${prot.lantusBase + 2} UI (+2 UI)`, campo: 'lantusBase', novoValor: prot.lantusBase + 2 }
            ]
          };
        }
      }

      const seqCafe = analise.gruposHumalog.find((g) => g.refeicaoAlvo === 'Café da Manhã');
      if (seqCafe) {
        const check = contarDiasConsecutivosAcima(usuario, seqCafe.momentos, 150, dataISO);
        if (check.contagem >= Number(prot.diasSequencia)) {
          detalhes.push(`Histórico Humalog Jejum/Café: ${check.contagem} dias seguidos > 150 mg/dL. Aumentar +1 UI de Humalog no Café.`);
        }
      }

      const ehHipo = glicemia <= 100;
      return {
        qual: 'Lantus (Aplicar em Jejum)',
        quando: ajusteLantus < 0 ? `Redução de ${Math.abs(ajusteLantus)} UI hoje` : 'Aplicação matinal em Jejum',
        dose: formatarUI(doseLantus),
        status: glicemia <= 80
          ? 'Hipoglicemia / Limite ≤ 80 mg/dL (-4 UI)'
          : glicemia <= 100
          ? 'Glicemia ≤ 100 mg/dL (-2 UI)'
          : 'Aplicação de Lantus em Jejum',
        orientacao: ajusteLantus < 0
          ? `Aplicar ${formatarUI(doseLantus)} de Lantus (${prot.lantusBase} UI ${ajusteLantus} UI). ${glicemia < 70 ? 'Atenção: trate a hipoglicemia antes!' : ''}`
          : `Aplicar ${formatarUI(doseLantus)} de Lantus em Jejum.`,
        classeEstado: glicemia <= 80 ? 'estado-perigo' : ehHipo ? 'estado-alerta' : 'estado-normal',
        detalhes,
        ajusteRapido
      };
    }

    // CASO B: NOITE OU MADRUGADA -> Avaliação para redução ou monitoramento da Lantus
    if (momento === 'Noite' || momento === 'Madrugada') {
      let reducao = 0;
      if (glicemia <= 80) reducao = 4;
      else if (glicemia <= 100) reducao = 2;

      const novaDoseLantus = Math.max(0, Number(prot.lantusBase) - reducao);
      const doseRefJantar = formatarUI(obterDoseHumalogAntesRefeicao(prot, 'Jantar'));
      const doseRefCafe = formatarUI(obterDoseHumalogAntesRefeicao(prot, 'Café da Manhã'));

      if (reducao > 0) {
        detalhes.push(`Regra ${momento} (≤ ${glicemia <= 80 ? '80' : '100'} mg/dL): diminuir ${reducao} UI de Lantus (${prot.lantusBase} UI - ${reducao} UI = ${novaDoseLantus} UI).`);
        return {
          qual: 'Lantus (Ajuste Noturno)',
          quando: `${momento} • Reduzir ${reducao} UI`,
          dose: `${formatarUI(novaDoseLantus)} (-${reducao} UI)`,
          status: `Atenção na ${momento}: Glicemia ≤ ${glicemia <= 80 ? '80' : '100'} mg/dL`,
          orientacao: `Diminuir ${reducao} UI de Lantus (de ${prot.lantusBase} UI para ${novaDoseLantus} UI). ${glicemia < 70 ? 'Ingira carboidrato rápido imediatamente se estiver abaixo de 70 mg/dL.' : ''}`,
          classeEstado: glicemia <= 80 ? 'estado-perigo' : 'estado-alerta',
          detalhes,
          ajusteRapido: null
        };
      }

      if (glicemia > 200) {
        detalhes.push(`Glicemia acima de 200 mg/dL na ${momento}. Se repetir por ${prot.diasSequencia} a 4 dias seguidos, aumentar +1 UI ou +2 UI na Lantus em jejum.`);
        detalhes.push(`Lembrete: apesar do monitoramento, ela ainda deve tomar a unidade de Humalog nas refeições (Café: ${doseRefCafe}, Jantar: ${doseRefJantar}).`);
        return {
          qual: 'Monitoramento Noturno (Lantus)',
          quando: `${momento} • Sem dose agora`,
          dose: `MONITORAR • Humalog: ${doseRefCafe}`,
          status: 'Glicemia > 200 mg/dL (Monitorar sequência)',
          orientacao: `MONITORAR: Se ficar acima de 200 mg/dL por 3 a 4 dias seguidos, aumente +1 UI ou +2 UI de Lantus no jejum seguinte. Apesar disso, ela ainda deve tomar a unidade de Humalog (ex.: Café ${doseRefCafe} / Jantar ${doseRefJantar}).`,
          classeEstado: 'estado-alerta',
          detalhes,
          ajusteRapido: null
        };
      }

      detalhes.push(`Glicemia estável na ${momento}. Manter Lantus habitual (${prot.lantusBase} UI) em jejum.`);
      return {
        qual: 'Monitoramento Noturno (Lantus)',
        quando: `${momento} • Apenas monitoramento`,
        dose: `Manter ${formatarUI(prot.lantusBase)}`,
        status: 'Glicemia Estável na Noite/Madrugada',
        orientacao: `Nenhuma dose necessária agora. Manter ${formatarUI(prot.lantusBase)} de Lantus no jejum.`,
        classeEstado: 'estado-normal',
        detalhes,
        ajusteRapido: null
      };
    }

    // CASO C: 2 HORAS APÓS AS REFEIÇÕES -> Apenas monitoramento / avaliação para o dia seguinte
    if (momento.startsWith('2h após')) {
      const refeicaoNome = momento.replace('2h após ', '');
      const doseRefeicao = obterDoseHumalogAntesRefeicao(prot, refeicaoNome);

      if (glicemia <= 100) {
        detalhes.push(`Apenas monitoramento — nenhuma dose é necessária aqui.`);
        detalhes.push(`Regra 2h após refeição (≤ 100 mg/dL): reduzir -1 UI na dose de Humalog de ${refeicaoNome} no dia seguinte.`);
        return {
          qual: `Monitoramento (${refeicaoNome})`,
          quando: '2h após refeição • Apenas monitoramento',
          dose: `MONITORAR • Humalog: `,
          status: 'Pós-Refeição ≤ 100 mg/dL (Apenas Monitoramento)',
          orientacao: `Apenas monitoramento — nenhuma dose é necessária aqui. Reduza -1 UI na dose de Humalog de ${refeicaoNome} no dia seguinte. Apesar disso, ela ainda deve tomar a unidade de Humalog (${formatarUI(doseRefeicao)}).`,
          classeEstado: 'estado-alerta',
          detalhes,
          ajusteRapido: null
        };
      }

      if (glicemia > 150) {
        const seq = contarDiasConsecutivosAcima(usuario, [momento], 150, dataISO);
        const totalDiasComHoje = seq.contagem + (usuario.historico.some((h) => h.data === dataISO && h.momento === momento) ? 0 : 1);
        detalhes.push(`Apenas monitoramento — nenhuma dose é necessária aqui.`);
        detalhes.push(`Glicemia 2h pós-refeição acima de 150 mg/dL (${totalDiasComHoje} dia(s) consecutivo(s) contando hoje).`);
        detalhes.push(`Apesar do monitoramento, ela ainda deve tomar a unidade de Humalog de ${refeicaoNome}: ${formatarUI(doseRefeicao)}.`);

        return {
          qual: `Monitoramento (${refeicaoNome})`,
          quando: '2h após refeição • Apenas monitoramento',
          dose: `MONITORAR • Humalog:`,
          status: 'Acima de 150 mg/dL (Apenas Monitoramento)',
          orientacao: `MONITORAR: Apenas monitoramento — nenhuma dose é necessária aqui. Se ficar acima de 150 mg/dL por 3 a 4 dias seguidos, aumente +1 UI de Humalog na refeição (${refeicaoNome}) no dia seguinte. Apesar disso, ela ainda deve tomar a unidade de Humalog: ${formatarUI(doseRefeicao)}.`,
          classeEstado: totalDiasComHoje >= Number(prot.diasSequencia) ? 'estado-perigo' : 'estado-alerta',
          detalhes,
          ajusteRapido: null
        };
      }

      detalhes.push(`Apenas monitoramento — nenhuma dose é necessária aqui.`);
      detalhes.push(`Glicemia 2h após ${refeicaoNome} dentro da meta (entre 101 e 150 mg/dL).`);
      return {
        qual: `Monitoramento (${refeicaoNome})`,
        quando: '2h após refeição • Apenas monitoramento',
        dose: `MONITORAR • Humalog: `,
        status: 'Glicemia Pós-Refeição Dentro da Meta',
        orientacao: `Apenas monitoramento — nenhuma dose é necessária aqui. Apesar disso, ela ainda deve tomar a unidade de Humalog de ${refeicaoNome} (${formatarUI(doseRefeicao)}) na refeição correspondente.`,
        classeEstado: 'estado-normal',
        detalhes,
        ajusteRapido: null
      };
    }

    // CASO D: ANTES DAS REFEIÇÕES (CAFÉ, ALMOÇO, JANTAR) -> Aplicação de Humalog
    const refeicaoNome = momento.replace('Antes do ', '');
    const campoAntesRefeicao = refeicaoNome.includes('Café')
      ? 'humalogAntesCafe'
      : refeicaoNome.includes('Almoço')
      ? 'humalogAntesAlmoco'
      : 'humalogAntesJantar';

    let doseHumalog = obterDoseHumalogAntesRefeicao(prot, refeicaoNome);
    detalhes.push(`Dose configurada Antes do ${refeicaoNome}: ${formatarUI(doseHumalog)}.`);

    const ontemISO = obterDataAnteriorISO(dataISO);
    const teveBaixaOntem = usuario.historico.some(
      (r) => r.data === ontemISO && r.momento === `2h após ${refeicaoNome}` && r.glicemia <= 100
    );

    if (teveBaixaOntem && doseHumalog > 0) {
      doseHumalog = Math.max(0, doseHumalog - 1);
      detalhes.push(`Ajuste automático do dia anterior: ontem 2h após ${refeicaoNome} ficou ≤ 100 mg/dL (-1 UI aplicada hoje -> ${formatarUI(doseHumalog)}).`);
    }

    const momentosCheck = refeicaoNome.includes('Café')
      ? ['Jejum (Ao acordar)', '2h após Café da Manhã']
      : [`2h após ${refeicaoNome}`];
    const seqAlta = contarDiasConsecutivosAcima(usuario, momentosCheck, 150, ontemISO);
    if (seqAlta.contagem >= Number(prot.diasSequencia) && !teveBaixaOntem) {
      doseHumalog += 1;
      detalhes.push(`Ajuste automático de sequência: ${seqAlta.contagem} dias seguidos > 150 mg/dL (+1 UI aplicada hoje -> ${formatarUI(doseHumalog)}).`);
    }

    if (situacaoRefeicao === 'sem-refeicao') {
      detalhes.push('Regra de Hipoglicemia: Sem refeição, não aplica Humalog.');
      return {
        qual: `Humalog (${refeicaoNome})`,
        quando: 'Sem refeição • Não aplicar',
        dose: '0 UI (NÃO APLICAR)',
        status: 'Sem Refeição = Sem Humalog',
        orientacao: 'Como você não vai fazer a refeição, NÃO aplique Humalog para evitar hipoglicemia.',
        classeEstado: 'estado-alerta',
        detalhes,
        ajusteRapido: null
      };
    }

    if (situacaoRefeicao === 'comeu-mal') {
      const metade = doseHumalog / 2;
      detalhes.push(`Regra de Hipoglicemia: Comeu mal -> aplicar metade da dose (${formatarUI(doseHumalog)} ÷ 2 = ${formatarUI(metade)}).`);
      return {
        qual: `Humalog (${refeicaoNome})`,
        quando: 'Comeu mal • Metade da dose',
        dose: formatarUI(metade),
        status: 'Refeição Reduzida (Metade da Humalog)',
        orientacao: `Como comeu mal, aplique metade da dose de Humalog: ${formatarUI(metade)}.`,
        classeEstado: 'estado-alerta',
        detalhes,
        ajusteRapido: null
      };
    }

    if (glicemia < 70) {
      detalhes.push('Atenção: glicemia abaixo de 70 mg/dL antes da refeição. Corrija a hipoglicemia antes de aplicar insulina.');
      return {
        qual: `Humalog (${refeicaoNome})`,
        quando: 'Tratar hipoglicemia primeiro!',
        dose: `0 UI agora (Base: ${formatarUI(doseHumalog)})`,
        status: 'Hipoglicemia Antes da Refeição (< 70 mg/dL)',
        orientacao: `Ingira 15g de carboidrato rápido, aguarde 15 minutos e confirme a subida da glicemia antes de comer e aplicar Humalog (${formatarUI(doseHumalog)}).`,
        classeEstado: 'estado-perigo',
        detalhes,
        ajusteRapido: null
      };
    }

    if (glicemia > 200) {
      const novaDoseSugerida = doseHumalog + 1;
      detalhes.push(`Glicemia elevada antes do ${refeicaoNome} (> 200 mg/dL). Dose habitual configurada: ${formatarUI(doseHumalog)}.`);
      return {
        qual: `Humalog (${refeicaoNome})`,
        quando: `Antes do ${refeicaoNome} • Monitorar > 200`,
        dose: `MONITORAR • Humalog: ${formatarUI(doseHumalog)}`,
        status: 'Glicemia Elevada Antes da Refeição',
        orientacao: `MONITORAR: Apesar disso, ela ainda deve tomar a unidade de Humalog antes do ${refeicaoNome}: ${formatarUI(doseHumalog)}. Se a sequência elevada persistir por 3 a 4 dias, avalie ajuste com seu médico.`,
        classeEstado: 'estado-alerta',
        detalhes,
        ajusteRapido: {
          texto: `Deseja ajustar a dose de Humalog (Antes do ${refeicaoNome}) de ${formatarUI(doseHumalog)} para ${formatarUI(novaDoseSugerida)}?`,
          opcoes: [
            { label: `Atualizar para ${formatarUI(novaDoseSugerida)} (+1 UI)`, campo: campoAntesRefeicao, novoValor: novaDoseSugerida }
          ]
        }
      };
    }

    return {
      qual: `Humalog (${refeicaoNome})`,
      quando: `Antes do ${refeicaoNome}`,
      dose: formatarUI(doseHumalog),
      status: 'Aplicação de Humalog para Refeição',
      orientacao: `Aplicar ${formatarUI(doseHumalog)} de Humalog antes do ${refeicaoNome}. Lembre-se de medir novamente 2 horas após comer.`,
      classeEstado: 'estado-normal',
      detalhes,
      ajusteRapido: null
    };
  }

  function calcularInsulinaGeral(glicemia, perfil, momento, situacaoRefeicao, dataISO, usuario) {
    if (perfil === 'personalizado') {
      return calcularProtocoloPersonalizado(glicemia, momento, situacaoRefeicao, dataISO, usuario);
    }

    if (glicemia < 70) {
      return {
        qual: 'NÃO APLICAR',
        quando: 'Hipoglicemia (< 70 mg/dL)',
        dose: '0 UI',
        status: 'Atenção: Glicemia Baixa!',
        orientacao: 'Ingira 15g de carboidrato rápido e meça novamente em 15 minutos.',
        classeEstado: 'estado-perigo',
        detalhes: [],
        ajusteRapido: null
      };
    }

    let faixaIndex = 0;
    if (glicemia <= 140) faixaIndex = 0;
    else if (glicemia <= 180) faixaIndex = 1;
    else if (glicemia <= 220) faixaIndex = 2;
    else if (glicemia <= 260) faixaIndex = 3;
    else if (glicemia <= 300) faixaIndex = 4;
    else faixaIndex = 5;

    const tabelaPadrao = {
      sensivel: ['0 UI', '0 a 1 UI', '1 a 2 UI', '2 a 3 UI', '3 a 4 UI', '4 a 6 UI'],
      padrao: ['0 UI', '1 a 2 UI', '2 a 4 UI', '4 a 6 UI', '6 a 8 UI', '8 a 10 UI'],
      resistente: ['0 UI', '2 a 4 UI', '4 a 6 UI', '6 a 8 UI', '8 a 10 UI', '10 a 12 UI']
    };

    const dose = tabelaPadrao[perfil][faixaIndex];
    return {
      qual: 'Correção Padrão',
      quando: momento,
      dose,
      status: faixaIndex === 0 ? 'Dentro da Meta (Até 140 mg/dL)' : 'Correção Conforme Tabela Médica',
      orientacao: faixaIndex === 0
        ? 'Nenhuma unidade extra necessária pela tabela padrão.'
        : `Aplicar ${dose} conforme perfil ${nomePerfilLegivel(perfil)}.`,
      classeEstado: faixaIndex === 0 ? 'estado-normal' : faixaIndex >= 4 ? 'estado-perigo' : 'estado-alerta',
      detalhes: [],
      ajusteRapido: null
    };
  }

  function nomePerfilLegivel(perfil) {
    const mapa = {
      personalizado: 'Minha Tabela',
      sensivel: 'Sensível',
      padrao: 'Padrão',
      resistente: 'Resistente'
    };
    return mapa[perfil] || perfil;
  }

  function nomeSituacaoLegivel(sit) {
    const mapa = {
      normal: 'Refeição normal',
      'sem-refeicao': 'Sem refeição',
      'comeu-mal': 'Comeu mal'
    };
    return mapa[sit] || sit;
  }

  // =========================================================
  // 6. INTERAÇÃO DO FORMULÁRIO E RESULTADO EM TEMPO REAL
  // =========================================================
  const botoesPerfil = document.querySelectorAll('.btn-perfil');
  const inputGlicemia = document.getElementById('input-glicemia');
  const inputData = document.getElementById('input-data');
  const inputHora = document.getElementById('input-hora');
  const inputMomento = document.getElementById('input-momento');
  const inputSituacaoRefeicao = document.getElementById('input-situacao-refeicao');
  const grupoSituacaoRefeicao = document.getElementById('grupo-situacao-refeicao');
  const formGlicemia = document.getElementById('form-glicemia');

  const caixaResultado = document.getElementById('caixa-resultado');
  const statusGlicemiaEl = document.getElementById('status-glicemia');
  const qualInsulinaEl = document.getElementById('qual-insulina');
  const quandoAplicarEl = document.getElementById('quando-aplicar');
  const doseInsulinaEl = document.getElementById('dose-insulina');
  const textoOrientacaoEl = document.getElementById('texto-orientacao');
  const caixaRegrasAtivasEl = document.getElementById('caixa-regras-ativas');
  const listaRegrasAtivasEl = document.getElementById('lista-regras-ativas');

  const acaoAjusteBaseEl = document.getElementById('acao-ajuste-base');
  const textoAjusteBaseEl = document.getElementById('texto-ajuste-base');
  const containerBotoesAjusteEl = document.getElementById('container-botoes-ajuste');

  function preencherDataHoraAtuais() {
    const agora = new Date();
    inputData.value = agora.toISOString().split('T')[0];
    inputHora.value = agora.toTimeString().slice(0, 5);
  }

  function atualizarVisibilidadeRefeicao() {
    const ehAntesRefeicao = inputMomento.value.startsWith('Antes do');
    grupoSituacaoRefeicao.hidden = !ehAntesRefeicao;
    if (!ehAntesRefeicao) {
      inputSituacaoRefeicao.value = 'normal';
    }
  }

  botoesPerfil.forEach((btn) => {
    btn.addEventListener('click', () => {
      const usuario = getUsuarioLogado();
      if (!usuario) return;
      usuario.perfil = btn.dataset.perfil;
      salvarEstado();
      atualizarInterface();
      atualizarPreviaResultado();
    });
  });

  function renderizarPainelAlertasHistorico() {
    const usuario = getUsuarioLogado();
    const painel = document.getElementById('painel-alertas-historico');
    const lista = document.getElementById('lista-alertas-historico');
    if (!usuario) return;

    const dataRef = inputData.value || new Date().toISOString().split('T')[0];
    const analise = analisarHistoricoCompleto(usuario, dataRef);

    lista.innerHTML = '';
    if (analise.alertas.length === 0) {
      painel.hidden = true;
      return;
    }

    analise.alertas.forEach((alerta) => {
      const li = document.createElement('li');
      li.textContent = alerta.mensagem;
      lista.appendChild(li);
    });
    painel.hidden = false;
  }

  function atualizarPreviaResultado() {
    atualizarVisibilidadeRefeicao();
    renderizarPainelAlertasHistorico();

    const valor = Number(inputGlicemia.value);
    caixaResultado.classList.remove('estado-normal', 'estado-alerta', 'estado-perigo');
    acaoAjusteBaseEl.hidden = true;

    const usuario = getUsuarioLogado();
    if (!usuario || !valor || valor < 20) {
      statusGlicemiaEl.textContent = 'Digite sua glicemia ao lado';
      qualInsulinaEl.textContent = '--';
      quandoAplicarEl.textContent = '--';
      doseInsulinaEl.textContent = '-- UI';
      textoOrientacaoEl.textContent = 'O cálculo considerará sua dose-base, sua alimentação e seus registros dos dias anteriores.';
      caixaRegrasAtivasEl.hidden = true;
      listaRegrasAtivasEl.innerHTML = '';
      return;
    }

    const res = calcularInsulinaGeral(
      valor,
      usuario.perfil,
      inputMomento.value,
      inputSituacaoRefeicao.value,
      inputData.value,
      usuario
    );

    statusGlicemiaEl.textContent = res.status;
    qualInsulinaEl.textContent = res.qual;
    quandoAplicarEl.textContent = res.quando;
    doseInsulinaEl.textContent = res.dose;
    textoOrientacaoEl.textContent = res.orientacao;
    caixaResultado.classList.add(res.classeEstado);

    if (res.ajusteRapido) {
      textoAjusteBaseEl.textContent = res.ajusteRapido.texto;
      containerBotoesAjusteEl.innerHTML = '';
      res.ajusteRapido.opcoes.forEach((op) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-mini-ajuste';
        btn.textContent = op.label;
        btn.addEventListener('click', () => {
          usuario.protocolo[op.campo] = op.novoValor;
          if (op.campo === 'humalogAntesCafe') usuario.protocolo.humalogCafe = op.novoValor;
          if (op.campo === 'humalogAntesAlmoco') usuario.protocolo.humalogAlmoco = op.novoValor;
          if (op.campo === 'humalogAntesJantar') usuario.protocolo.humalogJantar = op.novoValor;
          salvarEstado();
          atualizarInterface();
          atualizarPreviaResultado();
          mostrarAviso(`Dose habitual atualizada para ${formatarUI(op.novoValor)}!`);
        });
        containerBotoesAjusteEl.appendChild(btn);
      });
      acaoAjusteBaseEl.hidden = false;
    }

    if (res.detalhes && res.detalhes.length > 0) {
      listaRegrasAtivasEl.innerHTML = '';
      res.detalhes.forEach((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        listaRegrasAtivasEl.appendChild(li);
      });
      caixaRegrasAtivasEl.hidden = false;
    } else {
      caixaRegrasAtivasEl.hidden = true;
      listaRegrasAtivasEl.innerHTML = '';
    }
  }

  inputGlicemia.addEventListener('input', atualizarPreviaResultado);
  inputData.addEventListener('change', atualizarPreviaResultado);
  inputMomento.addEventListener('change', atualizarPreviaResultado);
  inputSituacaoRefeicao.addEventListener('change', atualizarPreviaResultado);

  formGlicemia.addEventListener('submit', (e) => {
    e.preventDefault();
    const usuario = getUsuarioLogado();
    const valor = Number(inputGlicemia.value);
    if (!usuario || !valor) return;

    const resultado = calcularInsulinaGeral(
      valor,
      usuario.perfil,
      inputMomento.value,
      inputSituacaoRefeicao.value,
      inputData.value,
      usuario
    );

    usuario.historico.unshift({
      id: Date.now(),
      data: inputData.value,
      hora: inputHora.value,
      momento: inputMomento.value,
      glicemia: valor,
      situacaoRefeicao: inputSituacaoRefeicao.value,
      perfil: nomePerfilLegivel(usuario.perfil),
      dose: `${resultado.qual}: ${resultado.dose}`
    });

    salvarEstado();
    atualizarInterface();
    atualizarPreviaResultado();
    mostrarAviso(`Medição de ${valor} mg/dL salva! O histórico dos dias anteriores foi atualizado.`);
  });

  // =========================================================
  // 7. HISTÓRICO PRIVADO COM EDIÇÃO COMPLETA DE DADOS PASSADOS
  // =========================================================
  const corpoHistorico = document.getElementById('corpo-historico');
  const resumoEstatisticas = document.getElementById('resumo-estatisticas');
  const nomeUsuarioHistorico = document.getElementById('nome-usuario-historico');
  const cardEditarRegistro = document.getElementById('card-editar-registro');
  const formEditarRegistro = document.getElementById('form-editar-registro');

  function abrirEdicaoRegistro(item) {
    document.getElementById('edit-id').value = item.id;
    document.getElementById('edit-data').value = item.data;
    document.getElementById('edit-hora').value = item.hora;
    document.getElementById('edit-momento').value = item.momento;
    document.getElementById('edit-glicemia').value = item.glicemia;
    document.getElementById('edit-refeicao').value = item.situacaoRefeicao || 'normal';
    document.getElementById('edit-dose').value = item.dose;
    cardEditarRegistro.hidden = false;
    cardEditarRegistro.scrollIntoView({ behavior: 'smooth' });
  }

  document.getElementById('btn-cancelar-edicao').addEventListener('click', () => {
    cardEditarRegistro.hidden = true;
  });

  formEditarRegistro.addEventListener('submit', (e) => {
    e.preventDefault();
    const usuario = getUsuarioLogado();
    if (!usuario) return;

    const idAlvo = Number(document.getElementById('edit-id').value);
    const registro = usuario.historico.find((h) => h.id === idAlvo);
    if (!registro) return;

    registro.data = document.getElementById('edit-data').value;
    registro.hora = document.getElementById('edit-hora').value;
    registro.momento = document.getElementById('edit-momento').value;
    registro.glicemia = Number(document.getElementById('edit-glicemia').value);
    registro.situacaoRefeicao = document.getElementById('edit-refeicao').value;
    registro.dose = document.getElementById('edit-dose').value.trim();

    salvarEstado();
    cardEditarRegistro.hidden = true;
    atualizarInterface();
    atualizarPreviaResultado();
    mostrarAviso('Registro alterado! As análises de dias anteriores foram recalculadas.');
  });

  function renderizarHistorico() {
    const usuario = getUsuarioLogado();
    if (!usuario) return;

    nomeUsuarioHistorico.textContent = usuario.nome;
    corpoHistorico.innerHTML = '';

    const ordenados = obterRegistrosOrdenados(usuario);

    if (ordenados.length === 0) {
      resumoEstatisticas.innerHTML = '<span>Nenhuma medição registrada ainda na sua conta.</span>';
      corpoHistorico.innerHTML = '<tr><td colspan="7">Nenhum registro encontrado. Faça sua primeira medição na aba 1.</td></tr>';
      return;
    }

    const soma = ordenados.reduce((acc, item) => acc + item.glicemia, 0);
    const media = Math.round(soma / ordenados.length);

    resumoEstatisticas.innerHTML = `
      <span>Total de registros: ${ordenados.length}</span>
      <span>• Média glicêmica: ${media} mg/dL</span>
      <span>• Última medição: ${ordenados[0].glicemia} mg/dL (${ordenados[0].dose})</span>
    `;

    ordenados.forEach((item) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${formatarDataBR(item.data)}</td>
        <td>${item.hora}</td>
        <td>${item.momento}</td>
        <td><strong>${item.glicemia} mg/dL</strong></td>
        <td>${nomeSituacaoLegivel(item.situacaoRefeicao || 'normal')}</td>
        <td><strong>${item.dose}</strong></td>
        <td>
          <div class="acoes-linha-tabela">
            <button type="button" class="btn-editar" data-id="${item.id}">Alterar</button>
            <button type="button" class="btn-excluir" data-id="${item.id}">Apagar</button>
          </div>
        </td>
      `;
      corpoHistorico.appendChild(tr);
    });

    corpoHistorico.querySelectorAll('.btn-editar').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idEditar = Number(btn.dataset.id);
        const item = usuario.historico.find((h) => h.id === idEditar);
        if (item) abrirEdicaoRegistro(item);
      });
    });

    corpoHistorico.querySelectorAll('.btn-excluir').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idExcluir = Number(btn.dataset.id);
        usuario.historico = usuario.historico.filter((h) => h.id !== idExcluir);
        salvarEstado();
        renderizarHistorico();
        atualizarPreviaResultado();
        mostrarAviso('Registro removido e tendências recalculadas.');
      });
    });
  }

  document.getElementById('btn-copiar-resumo').addEventListener('click', () => {
    const usuario = getUsuarioLogado();
    const ordenados = usuario ? obterRegistrosOrdenados(usuario) : [];
    if (ordenados.length === 0) {
      mostrarAviso('Não há registros para copiar.');
      return;
    }
    const linhas = ordenados.slice(0, 12).map((h) => {
      return `• ${formatarDataBR(h.data)} às ${h.hora} (${h.momento}): ${h.glicemia} mg/dL -> ${h.dose}`;
    });
    const texto = `*GlicoHora - Histórico de ${usuario.nome}*\n\n` + linhas.join('\n');
    navigator.clipboard.writeText(texto).then(() => {
      mostrarAviso('Resumo copiado! Agora você pode colar no WhatsApp.');
    });
  });

  document.getElementById('btn-imprimir').addEventListener('click', () => {
    window.print();
  });

  function destacarColunaTabela() {
    const usuario = getUsuarioLogado();
    if (!usuario) return;
    document.querySelectorAll('#tabela-referencia [data-col]').forEach((celula) => {
      celula.classList.toggle('coluna-destaque', celula.dataset.col === usuario.perfil);
    });
  }

  // =========================================================
  // 8. CONFIGURAÇÃO EDITÁVEL DA TABELA PERSONALIZADA
  // =========================================================
  const formConfigProtocolo = document.getElementById('form-config-protocolo');
  const corpoResumoProtocolo = document.getElementById('corpo-resumo-protocolo');

  function preencherFormularioProtocolo() {
    const usuario = getUsuarioLogado();
    if (!usuario) return;
    const p = usuario.protocolo;

    document.getElementById('cfg-lantus-base').value = p.lantusBase;
    document.getElementById('cfg-humalog-cafe').value = p.humalogCafe;
    document.getElementById('cfg-humalog-almoco').value = p.humalogAlmoco;
    document.getElementById('cfg-humalog-jantar').value = p.humalogJantar;
    document.getElementById('cfg-humalog-antes-cafe').value = p.humalogAntesCafe ?? p.humalogCafe;
    document.getElementById('cfg-humalog-antes-almoco').value = p.humalogAntesAlmoco ?? p.humalogAlmoco;
    document.getElementById('cfg-humalog-antes-jantar').value = p.humalogAntesJantar ?? p.humalogJantar;
    document.getElementById('cfg-dias-sequencia').value = String(p.diasSequencia);
    document.getElementById('cfg-aumento-lantus').value = String(p.aumentoLantusSeq);

    corpoResumoProtocolo.innerHTML = `
      <tr>
        <td><strong>Lantus</strong><br><small>Habitual: ${formatarUI(p.lantusBase)}</small></td>
        <td>Aplicar em <strong>Jejum</strong> (avalia Jejum, Noite e Madrugada)</td>
        <td>
          <strong>≤ 100 mg/dL:</strong> diminuir 2 UI (${Math.max(0, p.lantusBase - 2)} UI)<br>
          <strong>≤ 80 mg/dL:</strong> diminuir 4 UI (${Math.max(0, p.lantusBase - 4)} UI)
        </td>
        <td>
          <strong>${p.diasSequencia} a 4 dias seguidos &gt; 200 mg/dL:</strong><br>
          aumentar <strong>+1 UI ou +2 UI</strong> no jejum do dia seguinte
        </td>
      </tr>
      <tr>
        <td><strong>Humalog</strong><br><small>Antes: Café ${formatarUI(p.humalogAntesCafe)} • Almoço ${formatarUI(p.humalogAntesAlmoco)} • Jantar ${formatarUI(p.humalogAntesJantar)}</small></td>
        <td>Antes das Refeições (2h após refeições: apenas monitoramento)</td>
        <td>
          <strong>Sem refeição:</strong> não aplica Humalog<br>
          <strong>Comeu mal:</strong> metade da UI<br>
          <strong>2h após refeição ≤ 100 mg/dL:</strong> -1 UI na refeição do dia seguinte
        </td>
        <td>
          <strong>${p.diasSequencia} a 4 dias seguidos &gt; 150 mg/dL</strong> (Jejum ou 2h após Café/Almoço/Jantar):<br>
          aumentar <strong>+1 UI</strong> na refeição do dia seguinte
        </td>
      </tr>
    `;
  }

  formConfigProtocolo.addEventListener('submit', (e) => {
    e.preventDefault();
    const usuario = getUsuarioLogado();
    if (!usuario) return;

    const antesCafe = Number(document.getElementById('cfg-humalog-antes-cafe').value);
    const antesAlmoco = Number(document.getElementById('cfg-humalog-antes-almoco').value);
    const antesJantar = Number(document.getElementById('cfg-humalog-antes-jantar').value);

    usuario.protocolo.lantusBase = Number(document.getElementById('cfg-lantus-base').value);
    usuario.protocolo.humalogCafe = Number(document.getElementById('cfg-humalog-cafe').value);
    usuario.protocolo.humalogAlmoco = Number(document.getElementById('cfg-humalog-almoco').value);
    usuario.protocolo.humalogJantar = Number(document.getElementById('cfg-humalog-jantar').value);
    usuario.protocolo.humalogAntesCafe = antesCafe;
    usuario.protocolo.humalogAntesAlmoco = antesAlmoco;
    usuario.protocolo.humalogAntesJantar = antesJantar;
    usuario.protocolo.diasSequencia = Number(document.getElementById('cfg-dias-sequencia').value);
    usuario.protocolo.aumentoLantusSeq = Number(document.getElementById('cfg-aumento-lantus').value);
    usuario.perfil = 'personalizado';

    salvarEstado();
    atualizarInterface();
    atualizarPreviaResultado();
    mostrarAviso('Doses habituais atualizadas! Todos os cálculos já usam os novos valores.');
  });

  // Observações extras
  const formRegraTabela = document.getElementById('form-regra-tabela');
  const corpoTabelaRegras = document.getElementById('corpo-tabela-regras');

  function renderizarTabelaRegras() {
    const usuario = getUsuarioLogado();
    if (!usuario) return;
    corpoTabelaRegras.innerHTML = '';

    if (usuario.regrasExtras.length === 0) {
      corpoTabelaRegras.innerHTML = '<tr><td colspan="5">Nenhuma observação extra adicionada.</td></tr>';
      return;
    }

    usuario.regrasExtras.forEach((regra, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${regra.insulina}</strong></td>
        <td>${regra.momento}</td>
        <td>${regra.condicao}</td>
        <td>${regra.acao}</td>
        <td><button type="button" class="btn-excluir" data-idx="${index}">Remover</button></td>
      `;
      corpoTabelaRegras.appendChild(tr);
    });

    corpoTabelaRegras.querySelectorAll('.btn-excluir').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        usuario.regrasExtras.splice(idx, 1);
        salvarEstado();
        renderizarTabelaRegras();
        mostrarAviso('Observação removida.');
      });
    });
  }

  formRegraTabela.addEventListener('submit', (e) => {
    e.preventDefault();
    const usuario = getUsuarioLogado();
    if (!usuario) return;

    const insulina = document.getElementById('regra-insulina').value.trim();
    const momento = document.getElementById('regra-momento').value.trim();
    const condicao = document.getElementById('regra-condicao').value.trim();
    const acao = document.getElementById('regra-acao').value.trim();

    if (!insulina || !condicao || !acao) return;

    usuario.regrasExtras.push({ insulina, momento, condicao, acao });
    salvarEstado();
    formRegraTabela.reset();
    renderizarTabelaRegras();
    mostrarAviso('Observação adicionada à sua tabela!');
  });

  // =========================================================
  // 9. UTILITÁRIOS E ATUALIZAÇÃO GERAL
  // =========================================================
  const avisoSistema = document.getElementById('aviso-sistema');
  let timerAviso = null;

  function mostrarAviso(mensagem) {
    avisoSistema.textContent = mensagem;
    avisoSistema.hidden = false;
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => {
      avisoSistema.hidden = true;
    }, 4500);
  }

  function atualizarInterface() {
    const usuario = getUsuarioLogado();
    if (!usuario) return;

    botoesPerfil.forEach((btn) => {
      btn.classList.toggle('ativo', btn.dataset.perfil === usuario.perfil);
    });

    destacarColunaTabela();
    renderizarHistorico();
    preencherFormularioProtocolo();
    renderizarTabelaRegras();
  }

  aplicarTamanhoFonte();
  verificarAutenticacao();
});