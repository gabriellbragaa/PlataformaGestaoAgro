import React, { useEffect, useState, useCallback } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    X,
    UserRound,
    BriefcaseBusiness,
    Search
} from "lucide-react";

import { funcionarioAPI, associadoAPI } from "../services/api";
import "../styles/Funcionarios.css";

function Funcionarios() {
    // ============================================================
    // ESTADOS
    // ============================================================

    const [funcionarios, setFuncionarios] = useState([]);
    const [associados, setAssociados] = useState([]);

    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState(null);

    const [modalAberto, setModalAberto] = useState(false);
    const [modoEdicao, setModoEdicao] = useState(false);

    const [funcionarioSelecionado, setFuncionarioSelecionado] = useState(null);

    const [form, setForm] = useState({
        id_associado: "",
        endereco: "",
        setor: ""
    });

    // ============================================================
    // CARREGAR DADOS
    // ============================================================

    const carregarDados = async () => {
        try {
            setLoading(true);
            setErro(null);

            const [funcionariosRes, associadosRes] = await Promise.all([
                funcionarioAPI.listar(),
                associadoAPI.listar()
            ]);

            setFuncionarios(funcionariosRes.data || funcionariosRes || []);
            setAssociados(associadosRes.data || associadosRes || []);
        } catch (error) {
            console.error("Erro ao carregar dados:", error);
            setErro(
                error.response?.data?.detail ||
                error.message ||
                "Erro ao carregar dados do servidor."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        carregarDados();
    }, []);

    // Fechar modal ao pressionar a tecla ESC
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
    // CONTROLE DO MODAL
    // ============================================================

    const abrirNovo = () => {
        setModoEdicao(false);
        setFuncionarioSelecionado(null);
        setForm({
            id_associado: "",
            endereco: "",
            setor: ""
        });
        setErro(null);
        setModalAberto(true);
    };

    const abrirEdicao = (funcionario) => {
        setModoEdicao(true);
        setFuncionarioSelecionado(funcionario);
        setForm({
            id_associado: String(funcionario.id_associado),
            endereco: funcionario.endereco || "",
            setor: funcionario.setor || ""
        });
        setErro(null);
        setModalAberto(true);
    };

    const fecharModal = () => {
        setModalAberto(false);
        setModoEdicao(false);
        setFuncionarioSelecionado(null);
        setForm({
            id_associado: "",
            endereco: "",
            setor: ""
        });
        setErro(null);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // ============================================================
    // SALVAR (CRIAR / ATUALIZAR)
    // ============================================================

    const salvarFuncionario = async (e) => {
        e.preventDefault();
        setErro(null);

        if (!form.id_associado) {
            setErro("Selecione um associado.");
            return;
        }

        if (!form.setor.trim()) {
            setErro("Informe o setor do funcionário.");
            return;
        }

        try {
            if (modoEdicao) {
                const payloadAtualizacao = {
                    id_associado: Number(form.id_associado),
                    endereco: form.endereco.trim() || null,
                    setor: form.setor.trim()
                };

                await funcionarioAPI.atualizar(
                    funcionarioSelecionado.id_func,
                    payloadAtualizacao
                );
            } else {
                const payloadCriacao = {
                    id_associado: Number(form.id_associado),
                    endereco: form.endereco.trim() || null,
                    setor: form.setor.trim()
                };

                await funcionarioAPI.criar(payloadCriacao);
            }

            fecharModal();
            await carregarDados();
        } catch (error) {
            console.error("Erro ao salvar funcionário:", error);
            setErro(
                error.response?.data?.detail ||
                error.message ||
                "Erro ao salvar funcionário."
            );
        }
    };

    // ============================================================
    // EXCLUIR
    // ============================================================

    const excluirFuncionario = async (id) => {
        const confirmar = window.confirm(
            "Tem certeza que deseja excluir este funcionário?"
        );

        if (!confirmar) return;

        try {
            setErro(null);
            await funcionarioAPI.excluir(id);
            await carregarDados();
        } catch (error) {
            console.error("Erro ao excluir funcionário:", error);
            setErro(
                error.response?.data?.detail ||
                error.message ||
                "Erro ao excluir funcionário."
            );
        }
    };

    // ============================================================
    // DISPONÍVEIS E FILTRADOS
    // ============================================================

    const associadosDisponiveis = associados.filter((associado) => {
        const jaFuncionario = funcionarios.some(
            (funcionario) => Number(funcionario.id_associado) === Number(associado.id_associado)
        );

        if (
            modoEdicao &&
            funcionarioSelecionado &&
            Number(funcionarioSelecionado.id_associado) === Number(associado.id_associado)
        ) {
            return true;
        }

        return !jaFuncionario;
    });

    const funcionariosFiltrados = funcionarios.filter((f) => {
        const termo = search.toLowerCase();
        const nome = (f.nome || "").toLowerCase();
        const setor = (f.setor || "").toLowerCase();
        const coop = (f.cooperativa || "").toLowerCase();
        return nome.includes(termo) || setor.includes(termo) || coop.includes(termo);
    });

    // ============================================================
    // COMPONENTE DE CARREGAMENTO
    // ============================================================

    if (loading) {
        return (
            <div className="func-container">
                <div className="func-header-title">
                    <BriefcaseBusiness size={28} className="text-green-600" />
                    <h1>Funcionários</h1>
                </div>
                <p style={{ marginTop: "1rem", color: "#64748b" }}>
                    Carregando dados da API...
                </p>
            </div>
        );
    }

    // ============================================================
    // INTERFACE PRINCIPAL
    // ============================================================

    return (
        <div className="func-container">
            {/* CABEÇALHO */}
            <div className="func-header">
                <div>
                    <div className="func-header-title">
                        <BriefcaseBusiness size={30} style={{ color: "#166534" }} />
                        <h1>Funcionários</h1>
                    </div>
                    <p style={{ color: "#64748b", marginTop: "0.25rem", fontSize: "0.95rem" }}>
                        Gerencie os associados vinculados como funcionários da cooperativa.
                    </p>
                </div>

                <button onClick={abrirNovo} className="func-btn-primary">
                    <Plus size={18} />
                    Novo funcionário
                </button>
            </div>

            {/* BARRA DE PESQUISA */}
            <div className="func-search-bar">
                <Search size={18} style={{ color: "#64748b" }} />
                <input
                    type="text"
                    placeholder="Buscar por nome, setor ou cooperativa..."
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

            {/* FEEDBACK DE ERRO FORA DO MODAL */}
            {erro && !modalAberto && (
                <div style={{ padding: "1rem", background: "#fee2e2", color: "#dc2626", borderRadius: "10px", marginBottom: "1.5rem" }}>
                    <strong>Atenção:</strong> {erro}
                </div>
            )}

            {/* TABELA DE FUNCIONÁRIOS */}
            <div className="func-table-card">
                <div style={{ overflowX: "auto" }}>
                    <table className="func-table">
                        <thead>
                            <tr>
                                <th>Funcionário (Produtor)</th>
                                <th>Cooperativa</th>
                                <th>Endereço</th>
                                <th>Setor</th>
                                <th>Administrador</th>
                                <th style={{ textAlign: "center" }}>Ações</th>
                            </tr>
                        </thead>

                        <tbody>
                            {funcionariosFiltrados.length === 0 ? (
                                <tr>
                                    <td colSpan="6" style={{ textAlign: "center", padding: "2.5rem", color: "#94a3b8" }}>
                                        Nenhum funcionário encontrado.
                                    </td>
                                </tr>
                            ) : (
                                funcionariosFiltrados.map((funcionario) => (
                                    <tr key={funcionario.id_func}>
                                        <td>
                                            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                                                <div className="func-avatar">
                                                    <UserRound size={20} />
                                                </div>
                                                <div>
                                                    <p style={{ fontWeight: 600, margin: 0 }}>
                                                        {funcionario.nome || "Não informado"}
                                                    </p>
                                                    <span style={{ fontSize: "0.8rem", color: "#64748b" }}>
                                                        ID Associado: #{funcionario.id_associado}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>{funcionario.cooperativa || "Não informado"}</td>
                                        <td>{funcionario.endereco || "Não informado"}</td>
                                        <td>
                                            <span className="func-badge func-badge-sector">
                                                {funcionario.setor || "Geral"}
                                            </span>
                                        </td>

                                        <td>
                                            {funcionario.administrador ? (
                                                <span className="func-badge func-badge-admin">Sim</span>
                                            ) : (
                                                <span className="func-badge func-badge-common">Não</span>
                                            )}
                                        </td>

                                        <td style={{ textAlign: "center" }}>
                                            <div style={{ display: "flex", justifyContent: "center", gap: "0.35rem" }}>
                                                <button
                                                    onClick={() => abrirEdicao(funcionario)}
                                                    className="func-action-btn edit"
                                                    title="Editar funcionário"
                                                >
                                                    <Pencil size={18} />
                                                </button>
                                                <button
                                                    onClick={() => excluirFuncionario(funcionario.id_func)}
                                                    className="func-action-btn delete"
                                                    title="Excluir funcionário"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL CADASTRAR / EDITAR */}
            {modalAberto && (
                <div className="func-modal-overlay" onClick={fecharModal}>
                    <div className="func-modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="func-modal-header">
                            <div>
                                <h2>{modoEdicao ? "Editar Funcionário" : "Novo Funcionário"}</h2>
                                <p>Vincule um associado para atuar no setor de trabalho.</p>
                            </div>
                            <button onClick={fecharModal} className="func-btn-close">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={salvarFuncionario} style={{ padding: "1.5rem" }}>
                            {erro && (
                                <div style={{ padding: "0.75rem", background: "#fee2e2", color: "#dc2626", borderRadius: "8px", marginBottom: "1rem", fontSize: "0.875rem" }}>
                                    {erro}
                                </div>
                            )}

                            <div className="func-form-group">
                                <label>Associado *</label>
                                <select
                                    name="id_associado"
                                    value={form.id_associado}
                                    onChange={handleChange}
                                    className="func-form-control"
                                    required
                                >
                                    <option value="">Selecione um associado</option>
                                    {associadosDisponiveis.map((associado) => (
                                        <option key={associado.id_associado} value={associado.id_associado}>
                                            {associado.nome} — {associado.cooperativa || "Sem Cooperativa"} (ID: {associado.id_associado})
                                        </option>
                                    ))}
                                </select>

                                {associadosDisponiveis.length === 0 && (
                                    <p style={{ fontSize: "0.8rem", color: "#ea580c", marginTop: "0.4rem" }}>
                                        Não existem associados disponíveis para vínculo.
                                    </p>
                                )}
                            </div>

                            <div className="func-form-group">
                                <label>Endereço</label>
                                <input
                                    type="text"
                                    name="endereco"
                                    value={form.endereco}
                                    onChange={handleChange}
                                    placeholder="Endereço de trabalho ou contato"
                                    className="func-form-control"
                                />
                            </div>

                            <div className="func-form-group">
                                <label>Setor *</label>
                                <input
                                    type="text"
                                    name="setor"
                                    value={form.setor}
                                    onChange={handleChange}
                                    placeholder="Ex.: Produção, Logística, Vendas..."
                                    className="func-form-control"
                                    required
                                />
                            </div>

                            <div className="func-modal-actions">
                                <button type="button" onClick={fecharModal} className="func-btn-secondary">
                                    Cancelar
                                </button>
                                <button type="submit" className="func-btn-primary">
                                    {modoEdicao ? "Salvar alterações" : "Cadastrar funcionário"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Funcionarios;