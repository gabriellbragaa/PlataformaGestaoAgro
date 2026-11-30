
import { useEffect, useState } from "react";
import {
    ResponsiveContainer,
    BarChart, Bar,
    LineChart, Line,
    PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid,
    Tooltip, Legend
} from "recharts";

import {
    TrendingUp,
    Users,
    ShoppingBasket,
    Building2,
    Package,
    RefreshCw
} from "lucide-react";

import api from "../services/api";
import "../styles/business-intelligence.css";



const CORES = [
    "#166534",
    "#16a34a",
    "#65a30d",
    "#ca8a04",
    "#0891b2"
];

const numero = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR");

const moeda = (valor) =>
    Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

function Indicador({ titulo, valor, descricao, Icon }) {
    return (
        <article className="bi-card">
            <div className="bi-card-icon">
                <Icon size={22} />
            </div>

            <span>{titulo}</span>
            <strong>{valor ?? "—"}</strong>
            <small>{descricao}</small>
        </article>
    );
}

function GraficoVazio({ mensagem }) {
    return (
        <div className="bi-empty">
            {mensagem || "Não existem dados para este período."}
        </div>
    );
}

export default function BusinessIntelligence() {
    const [dados, setDados] = useState(null);
    const [periodo, setPeriodo] = useState("30");
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    async function carregarDados() {
        try {
            setCarregando(true);
            setErro("");

            const resposta = await api.get("/dashboard/bi", {
                params: { dias: periodo }
            });

            setDados(resposta.data);
        } catch (error) {
            setErro(
                error.response?.data?.detail ||
                "Não foi possível carregar os indicadores de BI."
            );
        } finally {
            setCarregando(false);
        }
    }

    useEffect(() => {
        carregarDados();
    }, [periodo]);

    const kpis = dados?.indicadores || {};
    const vendas = dados?.vendas_por_periodo || [];
    const produtos = dados?.produtos_mais_vendidos || [];
    const cooperativas = dados?.cooperativas_desempenho || [];
    const recursos = dados?.recursos_por_status || [];
    const municipios = dados?.cooperativas_por_municipio || [];
    const qualidade = dados?.qualidade_produtos || [];

    return (
        <main className="bi-container">

            <header className="bi-header">
                <div>
                    <h1>Business Intelligence</h1>
                    <p>
                        Análise gerencial e suporte à tomada de decisão
                        do AutoAgro Nordeste.
                    </p>
                </div>

                <div className="bi-actions">
                    <select
                        value={periodo}
                        onChange={(e) => setPeriodo(e.target.value)}
                    >
                        <option value="7">Últimos 7 dias</option>
                        <option value="30">Últimos 30 dias</option>
                        <option value="90">Últimos 90 dias</option>
                        <option value="365">Último ano</option>
                    </select>

                    <button onClick={carregarDados} disabled={carregando}>
                        <RefreshCw size={16} />
                        Atualizar
                    </button>
                </div>
            </header>

            {erro && <div className="bi-error">{erro}</div>}

            {carregando && (
                <p>Carregando indicadores...</p>
            )}

            {!carregando && dados && (
                <>
                    <section className="bi-kpis">
                        <Indicador
                            titulo="Cooperativas"
                            valor={numero(kpis.total_cooperativas)}
                            descricao="Cooperativas cadastradas"
                            Icon={Building2}
                        />

                        <Indicador
                            titulo="Associados"
                            valor={numero(kpis.total_associados)}
                            descricao="Associados registrados"
                            Icon={Users}
                        />

                        <Indicador
                            titulo="Produtos"
                            valor={numero(kpis.total_produtos)}
                            descricao="Produtos cadastrados"
                            Icon={ShoppingBasket}
                        />

                        <Indicador
                            titulo="Recursos"
                            valor={numero(kpis.total_recursos)}
                            descricao="Recursos cadastrados"
                            Icon={Package}
                        />

                        <Indicador
                            titulo="Volume vendido"
                            valor={numero(kpis.volume_vendido)}
                            descricao="Soma das quantidades no período"
                            Icon={TrendingUp}
                        />
                    </section>

                    <section className="bi-section">
                        <h2>Evolução da comercialização</h2>
                        <p>Volume de produtos comercializados ao longo do período.</p>

                        {vendas.length ? (
                            <ResponsiveContainer width="100%" height={320}>
                                <LineChart data={vendas}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="periodo" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Line
                                        type="monotone"
                                        dataKey="quantidade"
                                        name="Quantidade vendida"
                                        stroke="#166534"
                                        strokeWidth={3}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <GraficoVazio />
                        )}
                    </section>

                    <section className="bi-grid">

                        <div className="bi-section">
                            <h2>Produtos mais comercializados</h2>
                            <p>Ranking por volume vendido.</p>

                            {produtos.length ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={produtos}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="produto" />
                                        <YAxis />
                                        <Tooltip />
                                        <Bar
                                            dataKey="quantidade"
                                            name="Quantidade"
                                            fill="#16a34a"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <GraficoVazio />
                            )}
                        </div>

                        <div className="bi-section">
                            <h2>Situação dos recursos</h2>
                            <p>Distribuição dos recursos cadastrados.</p>

                            {recursos.length ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={recursos}
                                            dataKey="quantidade"
                                            nameKey="status"
                                            outerRadius={100}
                                            label
                                        >
                                            {recursos.map((item, index) => (
                                                <Cell
                                                    key={item.status}
                                                    fill={CORES[index % CORES.length]}
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <GraficoVazio />
                            )}
                        </div>

                    </section>

                    <section className="bi-section">
                        <h2>Desempenho das cooperativas</h2>
                        <p>
                            Comparação da quantidade de associados e produtores.
                        </p>

                        {cooperativas.length ? (
                            <ResponsiveContainer width="100%" height={350}>
                                <BarChart data={cooperativas}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="cooperativa" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Bar
                                        dataKey="associados"
                                        name="Associados"
                                        fill="#166534"
                                    />
                                    <Bar
                                        dataKey="produtor"
                                        name="Produtores"
                                        fill="#ca8a04"
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <GraficoVazio />
                        )}
                    </section>

                    <section className="bi-section">
                        <h2>Indicadores para acompanhamento</h2>

                        <div className="bi-table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Cooperativa</th>
                                        <th>Associados</th>
                                        <th>Produtores</th>
                                        <th>Volume comercializado</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {cooperativas.map((item) => (
                                        <tr key={item.cooperativa}>
                                            <td>{item.cooperativa}</td>
                                            <td>{numero(item.associados)}</td>
                                            <td>{numero(item.produtor)}</td>
                                            <td>{numero(item.volume_vendido)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="bi-grid">

                        <div className="bi-section">
                            <h2>Cooperativas por município</h2>
                            <p>Distribuição das cooperativas e associados por cidade.</p>

                            {municipios.length ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={municipios}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="municipio" />
                                        <YAxis />
                                        <Tooltip />
                                        <Legend />
                                        <Bar
                                            dataKey="cooperativas"
                                            name="Cooperativas"
                                            fill="#166534"
                                        />
                                        <Bar
                                            dataKey="associados"
                                            name="Associados"
                                            fill="#ca8a04"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : <GraficoVazio />}
                        </div>

                        <div className="bi-section">
                            <h2>Qualidade dos produtos</h2>
                            <p>Média de qualidade por produto cadastrado.</p>

                            {qualidade.length ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={qualidade}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="produto" />
                                        <YAxis />
                                        <Tooltip />
                                        <Bar
                                            dataKey="qualidade_media"
                                            name="Qualidade média"
                                            fill="#0891b2"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : <GraficoVazio />}
                        </div>

                    </section>

                    <footer className="bi-footer">
                        Dados atualizados em: {
                            dados.gerado_em
                                ? new Date(dados.gerado_em).toLocaleString("pt-BR")
                                : "Não informado"
                        }
                    </footer>
                </>
            )}
        </main>
    );
}
