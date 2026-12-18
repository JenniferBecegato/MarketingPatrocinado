import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import html2canvas from 'html2canvas';
import Dashboard from '../pages/Dashboard';
import Conversoes from '../pages/Conversoes';
import Atendentes from '../pages/Atendentes';
import Anuncios from '../pages/Anuncios';
import { SECOES_RELATORIO } from './relatoriosService';
import '../styles/Pdf.css';


import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import logoCampos from '../assets/logo-campos.webp';


async function carregarLogo() {

  try {

    const imagem = new Image();

    await new Promise((resolve, reject) => {

      imagem.onload = resolve;

      imagem.onerror = reject;

      imagem.src = logoCampos;

    });

    const canvas =
      document.createElement('canvas');

    canvas.width = imagem.naturalWidth;

    canvas.height = imagem.naturalHeight;

    const contexto = canvas.getContext('2d');

    contexto.drawImage(imagem, 0, 0);

    return {

      dados: canvas.toDataURL('image/png'),

      largura: canvas.width,

      altura: canvas.height

    };

  } catch {

    return null;

  }

}


const menus = { resumo: Dashboard, conversoes: Conversoes, atendentes: Atendentes, anuncios: Anuncios };
const nomesMenus = { resumo: 'Dashboard', conversoes: 'Conversões', atendentes: 'Atendentes', anuncios: 'Anúncios' };
const quadro = () => new Promise(resolve => requestAnimationFrame(resolve));

export async function gerarPDF(relatorio, { analise, dadosImportados, secoes }, arquivo) {
  const doc = new jsPDF({ orientation: 'portrait', format: 'a4', unit: 'mm', compress: true });
  const logo = await carregarLogo();
  const area = document.createElement('div');
  area.className = 'pdf-menus';
  document.body.appendChild(area);
  const root = createRoot(area);
  const largura = 190;
  const limite = 282;
  let y;
  let inicioConteudo;
  let titulo;
  const topo = 23;

  function cabecalho() {
    if (logo) {
      const altura = 31 * logo.altura / logo.largura;
      doc.addImage(logo.dados, 'PNG', 10, 14 - altura / 2, 31, altura, 'logo');
    }
    doc.setTextColor('#193454').setFont('helvetica', 'bold').setFontSize(14);
    doc.text(titulo, logo ? 46 : 10, 14, { baseline: 'middle' });
    y = topo;
    inicioConteudo = topo;
  }

  function imprimirFiltros(id) {
    if (id === 'resumo' && analise.nome) {
      doc.setFont('helvetica', 'bold').setFontSize(10);
      const nome = doc.splitTextToSize(analise.nome, largura);
      doc.text(nome, 10, y);
      y += nome.length * 4.5 + 1;
    }
    let identificacao = relatorio.identificacao.slice(2, 7);
    if (id === 'atendentes') {
      identificacao = [...identificacao.slice(0, 2), ['Tag', 'ANÚNCIO']];
    } else if (id === 'anuncios') {
      identificacao = [['Período', 'Importação completa, sem filtros do dashboard']];
    }
    doc.setFont('helvetica', 'normal').setFontSize(9);
    const filtros = identificacao.map(([campo, valor]) => campo + ': ' + valor);
    const texto = doc.splitTextToSize(filtros.join('   |   '), largura);
    doc.text(texto, 10, y);
    y += texto.length * 4 + 1;
    inicioConteudo = y;
  }

  function novaPagina() {
    doc.addPage();
    cabecalho();
  }

  // Mantém o texto das tabelas selecionável e repete os títulos das colunas.
  function tabela(elemento) {
    const linhas = [...elemento.tBodies[0].rows];
    const celulas = linha => [...linha.cells].map(c => c.textContent.trim().replace(/\s+/g, ' '));
    autoTable(doc, {
      head: [celulas(elemento.tHead.rows[0])],
      body: linhas.map(celulas),
      startY: y, margin: { left: 10, right: 10, top: topo, bottom: 15 },
      rowPageBreak: 'avoid',
      styles: { fontSize: 8, cellPadding: 1.6, textColor: '#193454', valign: 'middle' },
      headStyles: { fillColor: '#193454', textColor: '#ffffff' },
      alternateRowStyles: { fillColor: '#f4f6f9' },
      willDrawPage: ({ pageNumber }) => { if (pageNumber > 1) cabecalho(); },
      didDrawCell: ({ section, row, column, cell }) => {
        if (section !== 'body') return;
        const link = linhas[row.index]?.cells[column.index]?.querySelector('a');
        if (link) doc.link(cell.x, cell.y, cell.width, cell.height, { url: link.href });
      }
    });
    y = doc.lastAutoTable.finalY + 4;
  }


  try {
    for (const secao of SECOES_RELATORIO.filter(item => secoes.includes(item.id))) {
      const Menu = menus[secao.id];
      flushSync(() => root.render(
        <Menu impressao analise={analise} dadosImportados={dadosImportados} filtros={analise.filtros} />
      ));
      await document.fonts.ready;
      await quadro();
      await quadro();
      if (titulo) doc.addPage();
      titulo = nomesMenus[secao.id];
      cabecalho();
      if (doc.getNumberOfPages() === 1) imprimirFiltros(secao.id);
      const blocos = [...area.firstElementChild.children];
      if (secao.id === 'conversoes') {
        const nota = blocos.findIndex(b => b.matches('.conversoes-observacao'));
        const detalhes = blocos.findIndex(b => b.querySelector('table'));
        if (nota > detalhes && detalhes >= 0) blocos.splice(detalhes, 0, ...blocos.splice(nota, 1));
      }
      for (const bloco of blocos) {
        if (!bloco.offsetHeight) continue;
        const grade = bloco.querySelector('table');
        const escala = largura / bloco.offsetWidth;
        const reserva = grade ? 22 : 0;
        if (y + bloco.offsetHeight * escala + reserva > limite && y > inicioConteudo) novaPagina();

        // Divide rankings extensos somente entre linhas completas.
        const inicio = bloco.getBoundingClientRect().top;
        const cortes = [...bloco.querySelectorAll('.atendente-barra-linha, .conversoes-barra-item, .anuncio-barra-item, .legenda-item, p')]
          .map(item => Math.floor(item.getBoundingClientRect().top - inicio));
        let pos = 0;
        while (pos < bloco.offsetHeight) {
          const fim = pos + Math.floor((limite - y) / escala);
          const ate = fim >= bloco.offsetHeight ? bloco.offsetHeight :
            cortes.filter(c => c > pos && c <= fim).at(-1) || fim;
          const altura = ate - pos;
          const canvas = await html2canvas(bloco, {
            scale: 2, backgroundColor: '#ffffff', logging: false,
            y: pos, height: altura
          });
          doc.addImage(canvas, 'PNG', 10, y, largura, altura * escala, undefined, 'FAST');
          y += altura * escala + 3;
          pos = ate;
          if (pos < bloco.offsetHeight) novaPagina();
        }
        if (grade) tabela(grade);
      }
    }
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setDrawColor('#d4ddeb').line(10, 285, 200, 285);
      doc.setTextColor('#475569').setFont('helvetica', 'normal').setFontSize(8);
      doc.text('Farmácia Campos | Uso interno', 10, 290);
      doc.text(`Página ${i} de ${total}`, 200, 290, { align: 'right' });
    }
    doc.save(arquivo + '.pdf');
  } finally {
    root.unmount();
    area.remove();
  }
}
