
/* =========================================
   CONVERTER QUANTIDADES
========================================= */

function converterQuantidade(valor) {

  if (typeof valor === 'number') {

    return Number.isSafeInteger(valor) &&
      valor >= 0
      ? valor
      : null;

  }

  const texto = String(valor ?? '')
    .trim()
    .replace(/\s/g, '');

  if (
    !/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,0+)?$/.test(texto)
  ) {
    return null;
  }

  const numero = Number(
    texto
      .replace(/\./g, '')
      .replace(',', '.')
  );

  return Number.isSafeInteger(numero) &&
    numero >= 0
      ? numero
      : null;
}


/* =========================================
   VALIDAR LINK DO CRIATIVO
========================================= */

function validarLink(valor) {

  try {

    const url = new URL(
      String(valor ?? '').trim()
    );

    if (
      url.protocol !== 'https:' &&
      url.protocol !== 'http:'
    ) {
      return '';
    }

    return url.href;

  } catch {

    return '';

  }
}


/* =========================================
   IDENTIFICAR TIPO DE LINK
========================================= */

function identificarPlataforma(link) {

  if (!link) return 'Não identificado';

  const dominio = new URL(link)
    .hostname
    .toLowerCase();

  if (
    dominio === 'instagram.com' ||
    dominio.endsWith('.instagram.com')
  ) {
    return 'Instagram';
  }

  if (
    dominio === 'fb.me' ||
    dominio === 'fb.com' ||
    dominio === 'facebook.com' ||
    dominio.endsWith('.facebook.com')
  ) {
    return 'Facebook';
  }

  if (
    dominio === 'wa.me' ||
    dominio === 'whatsapp.com' ||
    dominio.endsWith('.whatsapp.com')
  ) {
    return 'WhatsApp';
  }

  return 'Outros';
}


/* =========================================
   SOMAR CONTATOS
========================================= */

function somarContatos(registros) {

  if (
    !registros.length ||
    registros.some(item => item.contatos === null)
  ) {
    return null;
  }

  return registros.reduce(
    (total, item) => total + item.contatos,
    0
  );
}


/* =========================================
   PROCESSAMENTO DOS ANÚNCIOS
========================================= */

export function gerarDesempenhoAnuncios(
  dadosImportados
) {

  if (!dadosImportados) {
    return null;
  }

  const relatorio =
    dadosImportados.relatorios?.marketingAnuncio;

  if (!relatorio) {
    return null;
  }

  const dados = relatorio.dados || [];


  /* =========================================
     NORMALIZAR REGISTROS
  ========================================= */

  const registros = dados.map((item, index) => {

    const id = String(
      item['Anúncio'] ?? ''
    ).trim();

    const link = validarLink(item.Criativo);

    return {

      chave: index,

      id: id || 'Não identificado',

      identificado: Boolean(id),

      link,

      plataforma: identificarPlataforma(link),

      contatos: converterQuantidade(
        item.Contatos
      )

    };

  });


  /* =========================================
     AGRUPAR POR ANÚNCIO
  ========================================= */

  const grupos = new Map();

  for (const item of registros) {

    const chave = item.identificado
      ? item.id
      : '';

    if (!grupos.has(chave)) {
      grupos.set(chave, []);
    }

    grupos.get(chave).push(item);

  }

  const totalContatos = somarContatos(
    registros
  );


  /* =========================================
     RESULTADOS POR ANÚNCIO
  ========================================= */

  const anuncios = [...grupos.values()]
    .map(itens => {

      const contatos = somarContatos(itens);

      return {

        id: itens[0].id,

        identificado: itens[0].identificado,

        criativos: itens.length,

        contatos,

        percentual:
          totalContatos > 0 &&
          contatos !== null
            ? contatos / totalContatos * 100
            : null

      };

    })
    .sort((a, b) =>
      (b.contatos ?? -1) -
      (a.contatos ?? -1)
    );


  /* =========================================
     AGRUPAR POR TIPO DE LINK
  ========================================= */

  const gruposPlataformas = new Map();

  for (const item of registros) {

    if (
      !gruposPlataformas.has(item.plataforma)
    ) {

      gruposPlataformas.set(
        item.plataforma,
        []
      );

    }

    gruposPlataformas
      .get(item.plataforma)
      .push(item);

  }


  const plataformas =
    [...gruposPlataformas.entries()]
      .map(([nome, itens]) => {

        const quantidade = somarContatos(
          itens
        );

        return {

          nome,

          quantidade,

          percentual:
            totalContatos > 0 &&
            quantidade !== null
              ? quantidade / totalContatos * 100
              : null

        };

      })
      .sort((a, b) =>
        (b.quantidade ?? -1) -
        (a.quantidade ?? -1)
      );


  /* =========================================
     RETORNAR RESULTADOS
  ========================================= */

  return {

    nome: dadosImportados.nome,

    dataInicial: dadosImportados.dataInicial,

    dataFinal: dadosImportados.dataFinal,

    nomeArquivo: relatorio.nomeArquivo,

    totalAnuncios: anuncios.filter(
      item => item.identificado
    ).length,

    totalCriativos: registros.length,

    totalContatos,

    registrosInvalidos: registros.filter(
      item => item.contatos === null
    ).length,

    anuncios,

    plataformas,

    registros: registros.sort(
      (a, b) =>
        (b.contatos ?? -1) -
        (a.contatos ?? -1)
    )

  };
}
