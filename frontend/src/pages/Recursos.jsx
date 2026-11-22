import React, { useEffect, useState, useCallback } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    Package,
    Tractor,
    ShoppingCart,
    CheckCircle,
    MapPin,
    Calendar,
    Clock,
    Search
} from "lucide-react";

import { recursoAPI, produtorAPI, cooperativaAPI } from "../services/api";
import "../styles/Recursos.css";

function Recurso() {
    // ============================================================
    // ESTADOS
    // ============================================================
    const [recursos, setRecursos] = useState([]);
    const [produtores, setProdutores] = useState([]);
    const [cooperativas, setCooperativas] = useState([]);

    const [search, setSearch] = useState("");
    const [modalAberto, setModalAberto] = useState(false);
    const [modoEdicao, setModoEdicao] = useState(false);
    const [recursoSelecionado, setRecursoSelecionado] = useState(null);

    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState("");
    const [sucesso, setSucesso] = useState("");

    const [form, setForm] = useState({
        tipo_recurso: "Produto",
        categoria: "",
        nome: "",
        descricao: "",
        id_produtor: "",
        id_cooperativa: "",
        quantidade: "",
        unidade: "kg",
        valor: "",
        status: "Disponível",
        cidade: "",
        estado: "CE",
        endereco: "",
        ano: "",
        data_producao: "",
        horario_producao: "",
        qualidade: ""
    });

    // ============================================================
    // CARREGAR DADOS
    // ============================================================
    const carregarDados = async () => {
        setLoading(true);
        setErro("");

        try {
            const [recursosResponse, produtoresResponse, cooperativasResponse] =
                await Promise.all([
                    recursoAPI.listar(),
                    produtorAPI.listar(),
                    cooperativaAPI.listar()
                ]);

            setRecursos(recursosResponse.data || []);
            setProdutores(produtoresResponse.data || []);
            setCooperativas(cooperativasResponse.data || []);
        } catch (error) {
            console.error(error);
            setErro(
                error.response?.data?.detail || "Erro ao carregar os dados."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        carregarDados();
    }, []);

    // Fechar modal ao pressionar ESC
    const handleKeyDown = useCallback((e) => {
        if (e.key === "Escape") {
            fecharModal();
        }
    }, []);

    useEffect(() => {
        if (modalAberto) {
            window.addEventListener("keydown", handleKeyDown);
        }
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [modalAberto, handleKeyDown]);

    // ============================================================
    // CONTROLE DO FORMULÁRIO E MODAL
    // ============================================================
    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const abrirNovo = () => {
        setModoEdicao(false);
        setRecursoSelecionado(null);
        setForm({
            tipo_recurso: "Produto",
            categoria: "",
            nome: "",
            descricao: "",
            id_produtor: "",
            id_cooperativa: "",
            quantidade: "",
            unidade: "kg",
            valor: "",
            status: "Disponível",
            cidade: "",
            estado: "CE",
            endereco: "",
            ano: "",
            data_producao: "",
            horario_producao: "",
            qualidade: ""
        });
        setErro("");
        setSucesso("");
        setModalAberto(true);
    };

    const abrirEdicao = (recurso) => {
        setModoEdicao(true);
        setRecursoSelecionado(recurso);
        setForm({
            tipo_recurso: recurso.tipo_recurso || "Produto",
            categoria: recurso.categoria || "",
            nome: recurso.nome || "",
            descricao: recurso.descricao || "",
            id_produtor: recurso.id_produtor || "",
            id_cooperativa: recurso.id_cooperativa || "",
            quantidade: recurso.quantidade ?? "",
            unidade: recurso.unidade || "kg",
            valor: recurso.valor ?? "",
            status: recurso.status || "Disponível",
            cidade: recurso.cidade || "",
            estado: recurso.estado || "CE",
            endereco: recurso.endereco || "",
            ano: recurso.ano || "",
            data_producao: recurso.data_producao
                ? recurso.data_producao.substring(0, 10)
                : "",
            horario_producao: recurso.horario_producao
                ? recurso.horario_producao.substring(0, 5)
                : "",
            qualidade: recurso.qualidade || ""
        });
        setErro("");
        setSucesso("");
        setModalAberto(true);
    };

    const fecharModal = () => {
        setModalAberto(false);
        setRecursoSelecionado(null);
        setErro("");
    };

    // ============================================================
    // AÇÕES DA API (SALVAR / VENDER / EXCLUIR)
    // ============================================================
    const salvar = async (e) => {
        e.preventDefault();
        setErro("");
        setSucesso("");

        if (!form.nome.trim()) {
            setErro("Informe o nome do recurso.");
            return;
        }

        if (!form.categoria.trim()) {
            setErro("Informe a categoria.");
            return;
        }

        if (!form.id_produtor) {
            setErro("Selecione o produtor responsável.");
            return;
        }

        if (!form.quantidade || Number(form.quantidade) <= 0) {
            setErro("Informe uma quantidade válida.");
            return;
        }

        if (!form.valor || Number(form.valor) < 0) {
            setErro("Informe um valor válido.");
            return;
        }

        const dados = {
            tipo_recurso: form.tipo_recurso,
            categoria: form.categoria,
            nome: form.nome,
            descricao: form.descricao || null,
            id_produtor: Number(form.id_produtor),
            id_cooperativa: form.id_cooperativa ? Number(form.id_cooperativa) : null,
            quantidade: Number(form.quantidade),
            unidade: form.unidade,
            valor: Number(form.valor),
            status: form.status,
            cidade: form.cidade || null,
            estado: form.estado || null,
            endereco: form.endereco || null,
            ano: form.tipo_recurso === "Ferramenta" && form.ano ? Number(form.ano) : null,
            data_producao: form.tipo_recurso === "Produto" && form.data_producao ? form.data_producao : null,
            horario_producao: form.tipo_recurso === "Produto" && form.horario_producao ? form.horario_producao : null,
            qualidade: form.qualidade ? Number(form.qualidade) : null
        };

        try {
            if (modoEdicao) {
                await recursoAPI.atualizar(recursoSelecionado.id_recurso, dados);
                setSucesso("Recurso atualizado com sucesso!");
            } else {
                await recursoAPI.criar(dados);
                setSucesso("Recurso cadastrado com sucesso!");
            }

            await carregarDados();
            setTimeout(() => {
                fecharModal();
            }, 600);
        } catch (error) {
            console.error(error);
            setErro(
                error.response?.data?.detail || "Erro ao salvar recurso."
            );
        }
    };

    const marcarComoVendido = async (recurso) => {
        const confirmar = window.confirm(`Deseja marcar "${recurso.nome}" como vendido?`);
        if (!confirmar) return;

        try {
            await recursoAPI.vender(recurso.id_recurso);
            setSucesso(`"${recurso.nome}" foi marcado como vendido.`);
            await carregarDados();
        } catch (error) {
            console.error(error);
            setErro(
                error.response?.data?.detail || "Erro ao registrar venda."
            );
        }
    };

    const excluir = async (recurso) => {
        if (recurso.status === "Vendido") {
            setErro("Recursos vendidos não podem ser excluídos.");
            return;
        }

        const confirmar = window.confirm(`Deseja realmente excluir "${recurso.nome}"?`);
        if (!confirmar) return;

        try {
            await recursoAPI.deletar(recurso.id_recurso);
            setSucesso("Recurso excluído com sucesso!");
            await carregarDados();
        } catch (error) {
            console.error(error);
            setErro(
                error.response?.data?.detail || "Erro ao excluir recurso."
            );
        }
    };

    // ============================================================
    // MÉTODOS AUXILIARES E FILTRAGEM
    // ============================================================
    const formatarValor = (valor) => {
        return Number(valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    };

    const nomeProdutor = (id) => {
        const produtor = produtores.find((p) => Number(p.id_produtor) === Number(id));
        return produtor?.nome || `Produtor #${id}`;
    };

    const nomeCooperativa = (id) => {
        if (!id) return "Não informada";
        const cooperativa = cooperativas.find((c) => Number(c.id_cooperativa) === Number(id));
        return cooperativa?.nome || `Cooperativa #${id}`;
    };

    const recursosFiltrados = recursos.filter((r) => {
        const termo = search.toLowerCase();
        const nome = (r.nome || "").toLowerCase();
        const categoria = (r.categoria || "").toLowerCase();
        const cidade = (r.cidade || "").toLowerCase();
        return nome.includes(termo) || categoria.includes(termo) || cidade.includes(termo);
    });

    // ============================================================
    // RENDERIZAÇÃO PRINCIPAL
    // ============================================================
    return (
        <div className="recurso-container">
            {/* CABEÇALHO */}
            <div className="recurso-header">
                <div>
                    <h1>Recursos</h1>
                    <p>Gerencie ferramentas, equipamentos e produtos disponíveis para venda.</p>
                </div>

                <button onClick={abrirNovo} className="btn-recurso-primary">
                    <Plus size={18} />
                    Novo recurso
                </button>
            </div>

            {/* BARRA DE PESQUISA */}
            <div className="search-container">
                <Search size={18} />
                <input
                    type="text"
                    className="search-input"
                    placeholder="Buscar recurso por nome, categoria ou cidade..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                    <button
                        onClick={() => setSearch("")}
                        style={{ border: "none", background: "transparent", cursor: "pointer", color: "#94a3b8", display: "flex" }}
                        title="Limpar busca"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            {/* FEEDBACK DE MENSAGENS */}
            {erro && !modalAberto && (
                <div style={{ padding: "1rem", background: "#fee2e2", color: "#dc2626", borderRadius: "10px", marginBottom: "1.5rem" }}>
                    <strong>Atenção:</strong> {erro}
                </div>
            )}

            {sucesso && !modalAberto && (
                <div style={{ padding: "1rem", background: "#dcfce7", color: "#15803d", borderRadius: "10px", marginBottom: "1.5rem" }}>
                    {sucesso}
                </div>
            )}

            {/* LOADING E CARDS DE RECURSOS */}
            {loading ? (
                <div style={{ textAlign: "center", padding: "2.5rem", color: "#64748b" }}>
                    Carregando recursos...
                </div>
            ) : recursosFiltrados.length === 0 ? (
                <div style={{ backgroundColor: "#fff", borderRadius: "16px", padding: "3rem", textAlign: "center", border: "1px solid #e2e8f0" }}>
                    <Package size={48} style={{ color: "#94a3b8", marginBottom: "0.5rem" }} />
                    <h2 style={{ fontSize: "1.1rem", color: "#334155", margin: 0 }}>Nenhum recurso encontrado</h2>
                    <p style={{ color: "#64748b", margin: "0.25rem 0 0 0" }}>Cadastre um novo recurso para começar a gerenciar.</p>
                </div>
            ) : (
                <div className="recurso-grid">
                    {recursosFiltrados.map((recurso) => (
                        <div key={recurso.id_recurso} className="recurso-card">
                            <div className="recurso-card-body">
                                <div className="recurso-card-header">
                                    <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                                        <div className="recurso-icon-box">
                                            {recurso.tipo_recurso === "Ferramenta" ? (
                                                <Tractor size={22} />
                                            ) : (
                                                <Package size={22} />
                                            )}
                                        </div>
                                        <div className="recurso-card-title">
                                            <h2>{recurso.nome}</h2>
                                            <p>{recurso.categoria}</p>
                                        </div>
                                    </div>

                                    <span
                                        className={`badge-status ${recurso.status === "Disponível"
                                            ? "badge-disponivel"
                                            : recurso.status === "Vendido"
                                                ? "badge-vendido"
                                                : "badge-reservado"
                                            }`}
                                    >
                                        {recurso.status}
                                    </span>
                                </div>

                                {recurso.descricao && (
                                    <p style={{ fontSize: "0.875rem", color: "#475569", marginTop: "0.75rem", marginBottom: "0.75rem" }}>
                                        {recurso.descricao}
                                    </p>
                                )}

                                <div className="recurso-info-list">
                                    <div className="recurso-info-item">
                                        <span>Quantidade:</span>
                                        <strong>{recurso.quantidade} {recurso.unidade}</strong>
                                    </div>
                                    <div className="recurso-info-item">
                                        <span>Valor:</span>
                                        <strong className="valor-destaque">{formatarValor(recurso.valor)}</strong>
                                    </div>
                                    <div className="recurso-info-item">
                                        <span>Produtor:</span>
                                        <strong>{nomeProdutor(recurso.id_produtor)}</strong>
                                    </div>
                                    <div className="recurso-info-item">
                                        <span>Cooperativa:</span>
                                        <strong>{nomeCooperativa(recurso.id_cooperativa)}</strong>
                                    </div>

                                    {/* DETALHES ESPECÍFICOS */}
                                    {recurso.tipo_recurso === "Ferramenta" && recurso.ano && (
                                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#64748b", marginTop: "0.4rem" }}>
                                            <Calendar size={15} />
                                            <span>Ano: {recurso.ano}</span>
                                        </div>
                                    )}

                                    {recurso.tipo_recurso === "Produto" && (
                                        <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem", color: "#64748b", marginTop: "0.4rem" }}>
                                            {recurso.data_producao && (
                                                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                                                    <Calendar size={15} />
                                                    <span>Produção: {new Date(recurso.data_producao).toLocaleDateString("pt-BR")}</span>
                                                </div>
                                            )}
                                            {recurso.horario_producao && (
                                                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                                                    <Clock size={15} />
                                                    <span>Horário: {String(recurso.horario_producao).substring(0, 5)}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {(recurso.cidade || recurso.estado) && (
                                        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#64748b", marginTop: "0.4rem" }}>
                                            <MapPin size={15} />
                                            <span>{recurso.cidade}{recurso.cidade && recurso.estado ? " - " : ""}{recurso.estado}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* AÇÕES NO CARDFOOTER */}
                            <div className="recurso-card-footer">
                                {recurso.status !== "Vendido" ? (
                                    <>
                                        <button
                                            onClick={() => abrirEdicao(recurso)}
                                            className="btn-recurso-secondary"
                                            style={{ flex: 1, padding: "0.5rem", fontSize: "0.85rem", display: "inline-flex", justifyContent: "center", alignItems: "center", gap: "0.35rem" }}
                                        >
                                            <Pencil size={15} /> Editar
                                        </button>
                                        <button
                                            onClick={() => marcarComoVendido(recurso)}
                                            className="btn-recurso-primary"
                                            style={{ flex: 1, padding: "0.5rem", fontSize: "0.85rem", display: "inline-flex", justifyContent: "center", alignItems: "center", gap: "0.35rem" }}
                                        >
                                            <ShoppingCart size={15} /> Vender
                                        </button>
                                        <button
                                            onClick={() => excluir(recurso)}
                                            className="btn-icon-danger"
                                            title="Excluir recurso"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </>
                                ) : (
                                    <div style={{ width: "100%", padding: "0.5rem", backgroundColor: "#f1f5f9", color: "#64748b", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem", fontWeight: 600, fontSize: "0.85rem" }}>
                                        <CheckCircle size={16} /> Vendido
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* MODAL DE CADASTRO / EDIÇÃO */}
            {modalAberto && (
                <div className="modal-overlay-recurso" onClick={fecharModal}>
                    <div className="modal-content-recurso" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header-recurso">
                            <div>
                                <h2>{modoEdicao ? "Editar Recurso" : "Novo Recurso"}</h2>
                                <p>Cadastre informações detalhadas do produto ou ferramenta.</p>
                            </div>
                            <button onClick={fecharModal} className="btn-close">
                                <X size={22} />
                            </button>
                        </div>

                        <form onSubmit={salvar} className="modal-body-recurso">
                            {erro && (
                                <div style={{ padding: "0.75rem", background: "#fee2e2", color: "#dc2626", borderRadius: "8px", marginBottom: "1.25rem", fontSize: "0.875rem" }}>
                                    {erro}
                                </div>
                            )}

                            {/* TIPO DE RECURSO */}
                            <div style={{ marginBottom: "1.25rem" }}>
                                <label className="recurso-label">Tipo do recurso *</label>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, tipo_recurso: "Produto", unidade: "kg", ano: "" })}
                                        className={`btn-tipo-toggle ${form.tipo_recurso === "Produto" ? "active" : ""}`}
                                    >
                                        <Package size={18} /> Produto
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, tipo_recurso: "Ferramenta", unidade: "unidade", data_producao: "", horario_producao: "" })}
                                        className={`btn-tipo-toggle ${form.tipo_recurso === "Ferramenta" ? "active" : ""}`}
                                    >
                                        <Tractor size={18} /> Ferramenta
                                    </button>
                                </div>
                            </div>

                            <div className="form-grid">
                                <div>
                                    <label className="recurso-label">Nome *</label>
                                    <input
                                        type="text"
                                        name="nome"
                                        value={form.nome}
                                        onChange={handleChange}
                                        placeholder="Ex: Milho Verde, Trator Agrícola..."
                                        className="recurso-control"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="recurso-label">Categoria *</label>
                                    <input
                                        type="text"
                                        name="categoria"
                                        value={form.categoria}
                                        onChange={handleChange}
                                        placeholder="Ex: Grãos, Maquinário, Frutas..."
                                        className="recurso-control"
                                        required
                                    />
                                </div>

                                <div className="form-group-full">
                                    <label className="recurso-label">Descrição</label>
                                    <textarea
                                        name="descricao"
                                        value={form.descricao}
                                        onChange={handleChange}
                                        rows="3"
                                        placeholder="Detalhes sobre o estado do produto, especificações..."
                                        className="recurso-control"
                                    />
                                </div>

                                <div>
                                    <label className="recurso-label">Produtor *</label>
                                    <select
                                        name="id_produtor"
                                        value={form.id_produtor}
                                        onChange={handleChange}
                                        className="recurso-control"
                                        required
                                    >
                                        <option value="">Selecione um produtor</option>
                                        {produtores.map((p) => (
                                            <option key={p.id_produtor} value={p.id_produtor}>
                                                {p.nome} (ID: #{p.id_produtor})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="recurso-label">Cooperativa</label>
                                    <select
                                        name="id_cooperativa"
                                        value={form.id_cooperativa}
                                        onChange={handleChange}
                                        className="recurso-control"
                                    >
                                        <option value="">Nenhuma (Venda individual)</option>
                                        {cooperativas.map((c) => (
                                            <option key={c.id_cooperativa} value={c.id_cooperativa}>
                                                {c.nome} (ID: #{c.id_cooperativa})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="recurso-label">Quantidade *</label>
                                    <input
                                        type="number"
                                        step="any"
                                        name="quantidade"
                                        value={form.quantidade}
                                        onChange={handleChange}
                                        placeholder="0.00"
                                        className="recurso-control"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="recurso-label">Unidade *</label>
                                    <select
                                        name="unidade"
                                        value={form.unidade}
                                        onChange={handleChange}
                                        className="recurso-control"
                                        required
                                    >
                                        {form.tipo_recurso === "Produto" ? (
                                            <>
                                                <option value="kg">Quilo (kg)</option>
                                                <option value="ton">Tonelada (ton)</option>
                                                <option value="sacas">Sacas</option>
                                                <option value="litros">Litros (L)</option>
                                                <option value="caixas">Caixas</option>
                                                <option value="unidade">Unidade</option>
                                            </>
                                        ) : (
                                            <>
                                                <option value="unidade">Unidade</option>
                                                <option value="conjunto">Conjunto</option>
                                                <option value="horas">Horas de uso</option>
                                            </>
                                        )}
                                    </select>
                                </div>

                                <div>
                                    <label className="recurso-label">Valor (R$) *</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        name="valor"
                                        value={form.valor}
                                        onChange={handleChange}
                                        placeholder="0,00"
                                        className="recurso-control"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="recurso-label">Status</label>
                                    <select
                                        name="status"
                                        value={form.status}
                                        onChange={handleChange}
                                        className="recurso-control"
                                    >
                                        <option value="Disponível">Disponível</option>
                                        <option value="Reservado">Reservado</option>
                                        <option value="Vendido">Vendido</option>
                                    </select>
                                </div>

                                {/* CAMPOS CONDICIONAIS */}
                                {form.tipo_recurso === "Ferramenta" && (
                                    <>
                                        <div>
                                            <label className="recurso-label">Ano de Fabricação</label>
                                            <input
                                                type="number"
                                                name="ano"
                                                value={form.ano}
                                                onChange={handleChange}
                                                placeholder="Ex: 2022"
                                                className="recurso-control"
                                            />
                                        </div>
                                        <div>
                                            <label className="recurso-label">Qualidade / Nota (1 a 5)</label>
                                            <input
                                                type="number"
                                                min="1"
                                                max="5"
                                                name="qualidade"
                                                value={form.qualidade}
                                                onChange={handleChange}
                                                placeholder="Ex: 5"
                                                className="recurso-control"
                                            />
                                        </div>
                                    </>
                                )}

                                {form.tipo_recurso === "Produto" && (
                                    <>
                                        <div>
                                            <label className="recurso-label">Data da Colheita</label>
                                            <input
                                                type="date"
                                                name="data_producao"
                                                value={form.data_producao}
                                                onChange={handleChange}
                                                className="recurso-control"
                                            />
                                        </div>
                                        <div>
                                            <label className="recurso-label">Horário da Colheita</label>
                                            <input
                                                type="time"
                                                name="horario_producao"
                                                value={form.horario_producao}
                                                onChange={handleChange}
                                                className="recurso-control"
                                            />
                                        </div>
                                        <div>
                                            <label className="recurso-label">Qualidade / Nota (1 a 5)</label>
                                            <input
                                                type="number"
                                                min="1"
                                                max="5"
                                                name="qualidade"
                                                value={form.qualidade}
                                                onChange={handleChange}
                                                placeholder="Ex: 5"
                                                className="recurso-control"
                                            />
                                        </div>
                                    </>
                                )}

                                <div>
                                    <label className="recurso-label">Cidade</label>
                                    <input
                                        type="text"
                                        name="cidade"
                                        value={form.cidade}
                                        onChange={handleChange}
                                        placeholder="Ex: Quixadá"
                                        className="recurso-control"
                                    />
                                </div>

                                <div>
                                    <label className="recurso-label">Estado (UF)</label>
                                    <input
                                        type="text"
                                        maxLength="2"
                                        name="estado"
                                        value={form.estado}
                                        onChange={handleChange}
                                        placeholder="Ex: CE"
                                        className="recurso-control"
                                        style={{ textTransform: "uppercase" }}
                                    />
                                </div>

                                <div className="form-group-full">
                                    <label className="recurso-label">Endereço de Retirada</label>
                                    <input
                                        type="text"
                                        name="endereco"
                                        value={form.endereco}
                                        onChange={handleChange}
                                        placeholder="Ex: Sítio São José, Zona Rural"
                                        className="recurso-control"
                                    />
                                </div>
                            </div>

                            <div className="modal-actions" style={{ marginTop: "1.75rem" }}>
                                <button type="button" onClick={fecharModal} className="btn-recurso-secondary">
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-recurso-primary">
                                    {modoEdicao ? "Salvar alterações" : "Cadastrar recurso"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Recurso;