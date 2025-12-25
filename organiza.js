const btnAdd = document.getElementById('btnAdd');
const modal = document.getElementById('modal');
const btnSalvar = document.getElementById('salvar');
const btnFechar = document.getElementById('fechar');
const btnExportar = document.getElementById('btnExportar');
const filtroMes = document.getElementById('filtroMes');
const toggleDark = document.getElementById('toggleDark');

let graficoB = null;
let editId = null;

// Configuração inicial do mês
if (filtroMes) filtroMes.value = new Date().toISOString().slice(0, 7);

// FORMATAÇÃO PARA REAL (R$)
const formatar = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);

const carregar = () => JSON.parse(localStorage.getItem('financas_db')) || [];
const guardar = (dados) => localStorage.setItem('financas_db', JSON.stringify(dados));

// Alternar Tema Escuro
toggleDark.onclick = () => {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('dark', isDark);
    toggleDark.textContent = isDark ? '☀️ Tema Claro' : '🌙 Tema Escuro';
};

if (localStorage.getItem('dark') === 'true') {
    document.body.classList.add('dark');
    toggleDark.textContent = '☀️ Tema Claro';
}

// Controle do Modal Pop-up
btnAdd.onclick = () => { editId = null; modal.classList.remove('hidden'); };
btnFechar.onclick = () => modal.classList.add('hidden');
window.onclick = (e) => { if (e.target === modal) modal.classList.add('hidden'); };

// Salvar Transação
btnSalvar.onclick = () => {
    const t = {
        id: editId || Date.now().toString(),
        tipo: document.getElementById('tipoTransacao').value,
        descricao: document.getElementById('descricao').value,
        categoria: document.getElementById('categoriaTransacao').value || 'Geral',
        valor: parseFloat(document.getElementById('valor').value),
        data: document.getElementById('dataTransacao').value
    };

    if (!t.descricao || isNaN(t.valor) || !t.data) return alert("Por favor, preencha todos os campos!");

    let db = carregar();
    if (editId) db[db.findIndex(x => x.id === editId)] = t;
    else db.push(t);

    guardar(db);
    modal.classList.add('hidden');
    atualizarUI();
};

// Funções Globais para a Tabela
window.excluir = (id) => {
    if (confirm("Deseja excluir este registro?")) {
        guardar(carregar().filter(x => x.id !== id));
        atualizarUI();
    }
};

window.editar = (id) => {
    const t = carregar().find(x => x.id === id);
    document.getElementById('tipoTransacao').value = t.tipo;
    document.getElementById('descricao').value = t.descricao;
    document.getElementById('valor').value = t.valor;
    document.getElementById('dataTransacao').value = t.data;
    document.getElementById('categoriaTransacao').value = t.categoria;
    editId = id;
    modal.classList.remove('hidden');
};

// Exportação CSV
btnExportar.onclick = () => {
    const db = carregar();
    let csv = "\uFEFFData;Descrição;Categoria;Tipo;Valor\n";
    db.forEach(x => csv += `${x.data};${x.descricao};${x.categoria};${x.tipo};${x.valor.toFixed(2).replace('.', ',')}\n`);
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    link.download = "financial_control_relatorio.csv";
    link.click();
};

// Atualização da Interface
function atualizarUI() {
    const db = carregar();
    const mes = filtroMes.value;
    const listaMes = db.filter(x => x.data.startsWith(mes));

    let ganhos = 0, despesas = 0;
    const corpo = document.getElementById('listaTransacoes');
    corpo.innerHTML = '';

    listaMes.forEach(x => {
        if (x.tipo === 'salario') ganhos += x.valor; else despesas += x.valor;
        corpo.innerHTML += `
            <tr>
                <td><strong>${x.descricao}</strong><br><small>${x.categoria}</small></td>
                <td>${formatar(x.valor)}</td>
                <td>
                    <button class="btn btn-edit" onclick="editar('${x.id}')">Editar</button>
                    <button class="btn btn-del" onclick="excluir('${x.id}')">Excluir</button>
                </td>
            </tr>`;
    });

    document.getElementById('valorSalario').textContent = formatar(ganhos);
    document.getElementById('totalGastos').textContent = formatar(despesas);
    document.getElementById('saldoRestante').textContent = formatar(ganhos - despesas);
    
    const perc = ganhos > 0 ? Math.min((despesas / ganhos) * 100, 100) : 0;
    document.getElementById('progress-fill').style.width = perc + '%';
    document.getElementById('porcentagemGasto').textContent = perc.toFixed(0) + '%';

    renderizarGrafico(ganhos, despesas);
}

// Gráfico de Barras Comparativo
function renderizarGrafico(g, d) {
    if (graficoB) graficoB.destroy();
    const ctx = document.getElementById('graficoBarras').getContext('2d');
    
    graficoB = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Ganhos', 'Despesas'],
            datasets: [{
                label: 'Resumo Mensal (R$)',
                data: [g, d],
                backgroundColor: ['#10b981', '#f43f5e'],
                borderRadius: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
        }
    });
}

filtroMes.onchange = atualizarUI;
window.onload = atualizarUI;