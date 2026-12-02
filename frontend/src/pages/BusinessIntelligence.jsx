import { useEffect, useMemo, useState } from "react";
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
    RefreshCw,
    MapPin,
    Route,
    BarChart3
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
    const produtos = dados?.produtos_mais_comprados || dados?.produtos_mais_vendidos || [];
    const produtores = dados?.produtores_mais_comprados || [];
    const cooperativas = dados?.cooperativas_desempenho || [];
    const recursos = dados?.recursos_por_status || [];
    const municipios = dados?.cooperativas_por_municipio || [];
    const regioes = dados?.regioes_mais_vendem || [];
    const qualidade = dados?.qualidade_produtos || [];
    const rotas = dados?.rotas_coleta || [];

    const comparativo = useMemo(() => {
        const topProduto = produtos[0];
        const topProdutor = produtores[0];
        const topRegiao = regioes[0];
        const topCoop = [...cooperativas].sort(
            (a, b) => Number(b.volume_vendido || 0) - Number(a.volume_vendido || 0)
        )[0];

        return {
            topProduto,
            topProdutor,
            topRegiao,
            topCoop
        };
    }, [produtos, produtores, regioes, cooperativas]);

    return (
        <main className="bi-container">

            <header className="bi-header">
                <div>
                    <h1>Business Intelligence</h1>
                    <p>
                        Análise gerencial, logística de coleta e suporte à tomada de decisão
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
                    {/* 1. INDICADORES PRINCIPAIS */}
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

                    {/* 2. ANÁLISE COMPARATIVA */}
                    <section className="bi-section">
                        <h2>
                            <BarChart3 size={18} /> Análise comparativa do período
                        </h2>
                        <p>
                            Comparativo entre os líderes de produto, produtor, região e cooperativa.
                        </p>

                        <div className="bi-kpis">
                            <Indicador
                                titulo="Produto líder"
                                valor={comparativo.topProduto?.produto || "—"}
                                descricao={
                                    comparativo.topProduto
                                        ? `${numero(comparativo.topProduto.quantidade)} unid/kg/L`
                                        : "Sem dados no período"
                                }
                                Icon={ShoppingBasket}
                            />

                            <Indicador
                                titulo="Produtor líder"
                                valor={comparativo.topProdutor?.produtor || "—"}
                                descricao={
                                    comparativo.topProdutor
                                        ? `${numero(comparativo.topProdutor.quantidade)} comprados`
                                        : "Sem dados no período"
                                }
                                Icon={Users}
                            />

                            <Indicador
                                titulo="Região líder em vendas"
                                valor={comparativo.topRegiao?.regiao || "—"}
                                descricao={
                                    comparativo.topRegiao
                                        ? `${numero(comparativo.topRegiao.volume_vendido)} vol. (${moeda(comparativo.topRegiao.faturamento)})`
                                        : "Sem dados no período"
                                }
                                Icon={MapPin}
                            />

                            <Indicador
                                titulo="Cooperativa maior volume"
                                valor={comparativo.topCoop?.cooperativa || "—"}
                                descricao={
                                    comparativo.topCoop
                                        ? `${numero(comparativo.topCoop.volume_vendido)} comercializados`
                                        : "Sem dados no período"
                                }
                                Icon={Building2}
                            />
                        </div>
                    </section>

                    {/* 3. EVOLUÇÃO DA COMERCIALIZAÇÃO */}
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

                    {/* 4. PRODUTOS MAIS COMPRADOS E PRODUTORES MAIS COMPRADOS */}
                    <section className="bi-grid">
                        <div className="bi-section">
                            <h2>Produtos mais comprados</h2>
                            <p>Ranking por quantidade e valor comprado pelas cooperativas.</p>

                            {produtos.length ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={produtos}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="produto" />
                                        <YAxis />
                                        <Tooltip
                                            formatter={(val, name) =>
                                                name === "Faturamento" ? moeda(val) : numero(val)
                                            }
                                        />
                                        <Legend />
                                        <Bar
                                            dataKey="quantidade"
                                            name="Quantidade comprada"
                                            fill="#16a34a"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <GraficoVazio />
                            )}
                        </div>

                        <div className="bi-section">
                            <h2>Produtores mais comprados</h2>
                            <p>Produtores com maior volume e receita gerada nas compras.</p>

                            {produtores.length ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={produtores}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="produtor" />
                                        <YAxis />
                                        <Tooltip
                                            formatter={(val, name) =>
                                                name === "Faturamento" ? moeda(val) : numero(val)
                                            }
                                        />
                                        <Legend />
                                        <Bar
                                            dataKey="quantidade"
                                            name="Quantidade"
                                            fill="#166534"
                                        />
                                        <Bar
                                            dataKey="faturamento"
                                            name="Faturamento"
                                            fill="#ca8a04"
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <GraficoVazio />
                            )}
                        </div>
                    </section>

                    {/* 5. REGIÕES QUE MAIS VENDEM E SITUAÇÃO DOS RECURSOS */}
                    <section className="bi-grid">
                        <div className="bi-section">
                            <h2>Regiões que mais vendem</h2>
                            <p>Comparação de volume vendido e faturamento por região do Ceará.</p>

                            {regioes.length ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={regioes}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="regiao" />
                                        <YAxis />
                                        <Tooltip
                                            formatter={(val, name) =>
                                                name === "Faturamento" ? moeda(val) : numero(val)
                                            }
                                        />
                                        <Legend />
                                        <Bar
                                            dataKey="volume_vendido"
                                            name="Volume vendido"
                                            fill="#166534"
                                        />
                                        <Bar
                                            dataKey="faturamento"
                                            name="Faturamento"
                                            fill="#0891b2"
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

                    {/* 6. LOCALIZAÇÃO DOS PRODUTORES MAIS COMPRADOS */}
                    <section className="bi-section">
                        <h2>
                            <MapPin size={18} /> Localização dos produtores mais comprados
                        </h2>
                        <p>
                            Municípios, regiões e endereços de origem dos produtores com maior compra.
                        </p>

                        {produtores.length ? (
                            <div className="bi-table-wrapper">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Produtor</th>
                                            <th>Tipo</th>
                                            <th>Município / Região</th>
                                            <th>Endereço</th>
                                            <th>Volume comprado</th>
                                            <th>Valor total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {produtores.map((item, idx) => (
                                            <tr key={item.id_produtor ?? `${item.produtor}-${idx}`}>
                                                <td>{item.produtor}</td>
                                                <td>{item.tipo || "—"}</td>
                                                <td>
                                                    {[item.municipio, item.regiao].filter(Boolean).join(" • ") || "—"}
                                                </td>
                                                <td>{item.endereco || "—"}</td>
                                                <td>{numero(item.quantidade)}</td>
                                                <td>{moeda(item.faturamento)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <GraficoVazio mensagem="Nenhum produtor com compras registradas no período." />
                        )}
                    </section>

                    {/* 7. ROTAS PARA COOPERATIVAS BUSCAREM NOS PRODUTORES */}
                    <section className="bi-section">
                        <h2>
                            <Route size={18} /> Rotas de coleta: cooperativas → produtores
                        </h2>
                        <p>
                            Planejamento de busca de produtos nos produtores por cooperativa, região e carga.
                        </p>

                        {rotas.length ? (
                            <div className="bi-table-wrapper">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Cooperativa</th>
                                            <th>Produtor</th>
                                            <th>Origem / Endereço</th>
                                            <th>Região</th>
                                            <th>Produtos</th>
                                            <th>Carga estimada</th>
                                            <th>Rota sugerida</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rotas.map((rota, idx) => (
                                            <tr key={rota.id_rota ?? `${rota.cooperativa}-${rota.produtor}-${idx}`}>
                                                <td>{rota.cooperativa || "Sem cooperativa"}</td>
                                                <td>{rota.produtor}</td>
                                                <td>{rota.endereco || rota.municipio || "—"}</td>
                                                <td>{rota.regiao || "—"}</td>
                                                <td>{rota.produtos || "—"}</td>
                                                <td>{numero(rota.volume_total)}</td>
                                                <td>
                                                    {rota.rota_sugerida ||
                                                        `${rota.cooperativa || "Base"} → ${rota.municipio || rota.regiao || rota.produtor}`}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <GraficoVazio mensagem="Nenhuma rota de coleta disponível para o período selecionado." />
                        )}
                    </section>

                    {/* 8. DESEMPENHO DAS COOPERATIVAS */}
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

                    {/* 9. INDICADORES PARA ACOMPANHAMENTO */}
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

                    {/* 10. MUNICÍPIOS E QUALIDADE */}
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