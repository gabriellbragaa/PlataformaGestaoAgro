
import React, { useEffect, useState } from "react";

import "../styles/Cooperativas.css";

import {
    Plus,
    Trash2,
    X,
    Building,
    Search,
    MapPin,
    Users,
    Phone,
    Calendar,
    Upload,
    FileSpreadsheet
} from "lucide-react";

import { cooperativaAPI } from "../services/api";

// Estado inicial do formulário
const formularioInicial = {
    nome: "",
    cnpj: "",
    telefone: "",
    cep: "",
    endereco: "",
    bairro: "",
    cidade: "",
    estado: "",
    anos_servico: "",
    quantidade_associados: "",
    capacidade_producao: "",
    latitude: "",
    longitude: "",
    associados_masculino: "",
    associados_feminino: "",
    associados_pf: "",
    associados_pj: ""
};

// Campos numéricos do banco
const camposNumericos = [
    "anos_servico",
    "quantidade_associados",
    "capacidade_producao",
    "associados_masculino",
    "associados_feminino",
    "associados_pf",
    "associados_pj"
];

const camposFormulario = [
    { name: "nome", label: "Nome da cooperativa", type: "text", required: true },
    { name: "cnpj", label: "CNPJ", type: "text", required: true },
    { name: "telefone", label: "Telefone", type: "text" },
    { name: "cep", label: "CEP", type: "text" },
    { name: "endereco", label: "Endereço", type: "text" },
    { name: "bairro", label: "Bairro", type: "text" },
    { name: "cidade", label: "Cidade", type: "text" },
    { name: "estado", label: "Estado (UF)", type: "text" },
    { name: "anos_servico", label: "Anos de serviço", type: "number" },
    { name: "quantidade_associados", label: "Quantidade de associados", type: "number" },
    { name: "capacidade_producao", label: "Capacidade de produção", type: "number" },
    { name: "latitude", label: "Latitude", type: "number", step: "any" },
    { name: "longitude", label: "Longitude", type: "number", step: "any" },
    { name: "associados_masculino", label: "Associados masculinos", type: "number" },
    { name: "associados_feminino", label: "Associados femininos", type: "number" },
    { name: "associados_pf", label: "Associados pessoa física", type: "number" },
    { name: "associados_pj", label: "Associados pessoa jurídica", type: "number" }
];

function Cooperativas() {
    const [cooperativas, setCooperativas] = useState([]);

    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState(null);

    const [modalAberto, setModalAberto] = useState(false);

    const [consultandoCNPJ, setConsultandoCNPJ] = useState(false);
    const [consultandoCEP, setConsultandoCEP] = useState(false);

    const [arquivo, setArquivo] = useState(null);
    const [importando, setImportando] = useState(false);
    const [resultadoImportacao, setResultadoImportacao] = useState(null);

    const [form, setForm] = useState({ ...formularioInicial });

    useEffect(() => {
        carregarCooperativas();
    }, []);

    // ==========================================
    // LISTAR COOPERATIVAS
    // ==========================================

    async function carregarCooperativas() {
        try {
            setLoading(true);
            setErro(null);

            const response = await cooperativaAPI.listar();

            setCooperativas(
                Array.isArray(response.data) ? response.data : []
            );

        } catch (error) {
            console.error("Erro ao carregar cooperativas:", error);

            setErro(
                error.response?.data?.detail ||
                "Erro ao carregar cooperativas."
            );
        } finally {
            setLoading(false);
        }
    }

    // ==========================================
    // FORMULÁRIO
    // ==========================================

    function abrirModal() {
        setForm({ ...formularioInicial });
        setModalAberto(true);
    }

    function fecharModal() {
        setModalAberto(false);
    }

    function handleChange(event) {
        const { name, value } = event.target;

        let valorFormatado = value;

        if (name === "cnpj") {
            valorFormatado = formatarCNPJ(value);
        }

        if (name === "cep") {
            valorFormatado = formatarCEP(value);
        }

        if (name === "estado") {
            valorFormatado = value.toUpperCase().slice(0, 2);
        }

        setForm((prev) => ({
            ...prev,
            [name]: valorFormatado
        }));
    }

    // ==========================================
    // FORMATAÇÃO
    // ==========================================

    function formatarCNPJ(valor) {
        const numeros = valor.replace(/\D/g, "").slice(0, 14);

        return numeros
            .replace(/^(\d{2})(\d)/, "$1.$2")
            .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
            .replace(/\.(\d{3})(\d)/, ".$1/$2")
            .replace(/(\d{4})(\d)/, "$1-$2");
    }

    function formatarCEP(valor) {
        const numeros = valor.replace(/\D/g, "").slice(0, 8);

        return numeros.replace(/^(\d{5})(\d)/, "$1-$2");
    }

    function calcularAnosServico(dataInicio) {
        if (!dataInicio) return "";

        const inicio = new Date(dataInicio);

        if (Number.isNaN(inicio.getTime())) return "";

        const hoje = new Date();

        let anos = hoje.getFullYear() - inicio.getFullYear();

        const mes = hoje.getMonth() - inicio.getMonth();

        if (
            mes < 0 ||
            (mes === 0 && hoje.getDate() < inicio.getDate())
        ) {
            anos--;
        }

        return Math.max(anos, 0);
    }

    // ==========================================
    // CONSULTAR CNPJ
    // ==========================================

    async function consultarCNPJ() {
        const cnpj = form.cnpj.replace(/\D/g, "");

        if (cnpj.length !== 14) {
            alert("Digite um CNPJ com 14 números.");
            return;
        }

        try {
            setConsultandoCNPJ(true);

            const response = await fetch(
                `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`
            );

            if (!response.ok) {
                throw new Error("CNPJ não encontrado.");
            }

            const dados = await response.json();

            setForm((prev) => ({
                ...prev,

                nome:
                    dados.nome_fantasia ||
                    dados.razao_social ||
                    "",

                telefone: dados.ddd_telefone_1 || "",

                cep: dados.cep
                    ? formatarCEP(String(dados.cep))
                    : "",

                endereco: dados.logradouro || "",
                bairro: dados.bairro || "",
                cidade: dados.municipio || "",
                estado: dados.uf || "",

                anos_servico: calcularAnosServico(
                    dados.data_inicio_atividade
                ),

                quantidade_associados: dados.qsa?.length || 0
            }));

            alert("Dados da empresa encontrados.");

        } catch (error) {
            console.error("Erro ao consultar CNPJ:", error);

            alert(
                "Não foi possível consultar este CNPJ."
            );
        } finally {
            setConsultandoCNPJ(false);
        }
    }

    // ==========================================
    // CONSULTAR CEP
    // ==========================================

    async function consultarCEP() {
        const cep = form.cep.replace(/\D/g, "");

        if (cep.length !== 8) {
            alert("Digite um CEP com 8 números.");
            return;
        }

        try {
            setConsultandoCEP(true);

            const response = await fetch(
                `https://viacep.com.br/ws/${cep}/json/`
            );

            if (!response.ok) {
                throw new Error("Erro ao consultar CEP.");
            }

            const dados = await response.json();

            if (dados.erro) {
                alert("CEP não encontrado.");
                return;
            }

            setForm((prev) => ({
                ...prev,
                endereco: dados.logradouro || "",
                bairro: dados.bairro || "",
                cidade: dados.localidade || "",
                estado: dados.uf || ""
            }));

        } catch (error) {
            console.error("Erro ao consultar CEP:", error);

            alert("Erro ao consultar CEP.");
        } finally {
            setConsultandoCEP(false);
        }
    }

    // ==========================================
    // IMPORTAR EXCEL / CSV
    // ==========================================

    function selecionarArquivo(event) {
        const selecionado = event.target.files?.[0];

        setResultadoImportacao(null);

        if (!selecionado) {
            setArquivo(null);
            return;
        }

        const extensao = selecionado.name
            .split(".")
            .pop()
            .toLowerCase();

        if (!["xlsx", "xls", "csv"].includes(extensao)) {
            alert("Selecione um arquivo .xlsx, .xls ou .csv.");

            event.target.value = "";
            setArquivo(null);

            return;
        }

        setArquivo(selecionado);
    }

    async function importarExcel() {
        if (!arquivo) {
            alert("Selecione um arquivo Excel ou CSV.");
            return;
        }

        const formData = new FormData();

        formData.append("arquivo", arquivo);

        try {
            setImportando(true);
            setResultadoImportacao(null);

            const response = await cooperativaAPI.importar(formData);

            setResultadoImportacao(response.data);

            setArquivo(null);

            const input = document.getElementById(
                "arquivo-cooperativas"
            );

            if (input) {
                input.value = "";
            }

            await carregarCooperativas();

        } catch (error) {
            console.error("Erro na importação:", error);

            alert(
                error.response?.data?.detail ||
                "Erro ao importar cooperativas."
            );
        } finally {
            setImportando(false);
        }
    }

    // ==========================================
    // CADASTRAR COOPERATIVA
    // ==========================================

    async function cadastrarCooperativa(event) {
        event.preventDefault();

        if (!form.nome.trim()) {
            alert("Informe o nome da cooperativa.");
            return;
        }

        const cnpjNumeros = form.cnpj.replace(/\D/g, "");

        if (cnpjNumeros.length !== 14) {
            alert("Informe um CNPJ com 14 números.");
            return;
        }

        try {
            const dados = {
                nome: form.nome.trim(),

                cnpj: form.cnpj.trim(),

                telefone: form.telefone.trim() || null,

                cep: form.cep.replace(/\D/g, "") || null,

                endereco: form.endereco.trim() || null,

                bairro: form.bairro.trim() || null,

                cidade: form.cidade.trim() || null,

                estado: form.estado.trim() || null,

                anos_servico: form.anos_servico
                    ? Number(form.anos_servico)
                    : null,

                quantidade_associados: form.quantidade_associados
                    ? Number(form.quantidade_associados)
                    : null,

                capacidade_producao: form.capacidade_producao
                    ? Number(form.capacidade_producao)
                    : null,

                latitude: form.latitude
                    ? Number(form.latitude)
                    : null,

                longitude: form.longitude
                    ? Number(form.longitude)
                    : null,

                associados_masculino: form.associados_masculino
                    ? Number(form.associados_masculino)
                    : null,

                associados_feminino: form.associados_feminino
                    ? Number(form.associados_feminino)
                    : null,

                associados_pf: form.associados_pf
                    ? Number(form.associados_pf)
                    : null,

                associados_pj: form.associados_pj
                    ? Number(form.associados_pj)
                    : null,

                parcerias: []
            };

            await cooperativaAPI.criar(dados);

            alert("Cooperativa cadastrada com sucesso!");

            fecharModal();

            await carregarCooperativas();

        } catch (error) {
            console.error("Erro ao cadastrar:", error);

            alert(
                error.response?.data?.detail ||
                "Erro ao cadastrar cooperativa."
            );
        }
    }

    // ==========================================
    // EXCLUIR COOPERATIVA
    // ==========================================

    async function excluirCooperativa(id) {
        const confirmar = window.confirm(
            "Deseja realmente excluir esta cooperativa?"
        );

        if (!confirmar) return;

        try {
            await cooperativaAPI.excluir(id);

            alert("Cooperativa excluída com sucesso!");

            await carregarCooperativas();

        } catch (error) {
            console.error("Erro ao excluir:", error);

            alert(
                error.response?.data?.detail ||
                "Erro ao excluir cooperativa."
            );
        }
    }

    // ==========================================
    // RENDERIZAÇÃO
    // ==========================================

    return (
        <div className="cooperativas-page">

            {/* CABEÇALHO */}

            <div className="page-header">

                <div>
                    <h2>Cooperativas</h2>

                    <p>
                        Cooperativas cadastradas no sistema
                    </p>
                </div>

                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        flexWrap: "wrap"
                    }}
                >

                    <label
                        htmlFor="arquivo-cooperativas"
                        className="btn-secondary"
                        style={{
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                        }}
                    >
                        <FileSpreadsheet size={18} />

                        {arquivo
                            ? arquivo.name
                            : "Selecionar Excel/CSV"}
                    </label>

                    <input
                        id="arquivo-cooperativas"
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={selecionarArquivo}
                        disabled={importando}
                        style={{ display: "none" }}
                    />

                    <button
                        type="button"
                        className="btn-primary"
                        onClick={importarExcel}
                        disabled={!arquivo || importando}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            opacity: !arquivo || importando ? 0.6 : 1
                        }}
                    >
                        <Upload size={18} />

                        {importando
                            ? "Importando..."
                            : "Importar"}
                    </button>

                    <button
                        type="button"
                        className="btn-primary"
                        onClick={abrirModal}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                        }}
                    >
                        <Plus size={18} />

                        Nova Cooperativa
                    </button>

                </div>
            </div>

            {/* ARQUIVO SELECIONADO */}

            {arquivo && (
                <div
                    className="table-container"
                    style={{
                        padding: "12px 16px",
                        marginBottom: "16px"
                    }}
                >
                    <p>
                        <FileSpreadsheet
                            size={17}
                            style={{
                                verticalAlign: "middle",
                                marginRight: "8px"
                            }}
                        />

                        <strong>Arquivo selecionado:</strong>{" "}
                        {arquivo.name}
                    </p>

                    <p>
                        Tamanho: {(arquivo.size / 1024).toFixed(2)} KB
                    </p>

                    <p>
                        Colunas esperadas conforme o modelo de importação
                        do backend.
                    </p>
                </div>
            )}

            {/* RESULTADO DA IMPORTAÇÃO */}

            {resultadoImportacao && (
                <div
                    className="table-container"
                    style={{
                        padding: "16px",
                        marginBottom: "16px"
                    }}
                >
                    <h3>Resultado da importação</h3>

                    <p>{resultadoImportacao.msg}</p>

                    <div
                        style={{
                            display: "flex",
                            gap: "24px",
                            flexWrap: "wrap"
                        }}
                    >
                        <p>
                            <strong>Total de linhas:</strong>{" "}
                            {resultadoImportacao.total_linhas}
                        </p>

                        <p>
                            <strong>Inseridos:</strong>{" "}
                            {resultadoImportacao.inseridos}
                        </p>

                        <p>
                            <strong>Ignorados:</strong>{" "}
                            {resultadoImportacao.ignorados}
                        </p>

                        <p>
                            <strong>Erros:</strong>{" "}
                            {resultadoImportacao.erros}
                        </p>
                    </div>

                    {resultadoImportacao.detalhes_erros?.length > 0 && (
                        <details>
                            <summary
                                style={{
                                    cursor: "pointer",
                                    fontWeight: 600
                                }}
                            >
                                Ver detalhes dos erros
                            </summary>

                            <div style={{ overflowX: "auto" }}>
                                <table className="custom-table">
                                    <thead>
                                        <tr>
                                            <th>Linha</th>
                                            <th>Nome</th>
                                            <th>Erro</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {resultadoImportacao.detalhes_erros.map(
                                            (item, index) => (
                                                <tr key={index}>
                                                    <td>{item.linha}</td>
                                                    <td>{item.nome}</td>
                                                    <td>{item.erro}</td>
                                                </tr>
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </details>
                    )}
                </div>
            )}

            {/* CARREGAMENTO */}

            {loading && (
                <div className="table-container">
                    <p>Carregando cooperativas...</p>
                </div>
            )}

            {/* ERRO */}

            {erro && (
                <div className="table-container">
                    <p style={{ color: "red" }}>{erro}</p>

                    <button
                        type="button"
                        className="btn-secondary"
                        onClick={carregarCooperativas}
                    >
                        Tentar novamente
                    </button>
                </div>
            )}

            {/* TABELA COMPLETA */}

            {!loading && !erro && (
                <div
                    className="table-container"
                    style={{ overflowX: "auto" }}
                >
                    <table
                        className="custom-table"
                        style={{
                            minWidth: "1800px",
                            whiteSpace: "nowrap"
                        }}
                    >
                        <thead>
                            <tr>
                                <th>ID</th>

                                <th>
                                    <Building size={16} /> Cooperativa
                                </th>

                                <th>CNPJ</th>
                                <th>Telefone</th>

                                <th>
                                    <MapPin size={16} /> CEP
                                </th>

                                <th>Endereço</th>
                                <th>Bairro</th>
                                <th>Cidade</th>
                                <th>Estado</th>

                                <th>
                                    <Calendar size={16} /> Anos de serviço
                                </th>

                                <th>
                                    <Users size={16} /> Associados
                                </th>

                                <th>Capacidade de produção</th>

                                <th>Latitude</th>
                                <th>Longitude</th>

                                <th>Masculino</th>
                                <th>Feminino</th>
                                <th>Pessoa Física</th>
                                <th>Pessoa Jurídica</th>

                                <th>Ações</th>
                            </tr>
                        </thead>

                        <tbody>

                            {cooperativas.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan="19"
                                        style={{
                                            textAlign: "center",
                                            padding: "30px"
                                        }}
                                    >
                                        Nenhuma cooperativa cadastrada.
                                    </td>
                                </tr>
                            ) : (

                                cooperativas.map((coop) => (

                                    <tr key={coop.id_cooperativa}>

                                        <td>
                                            {coop.id_cooperativa}
                                        </td>

                                        <td style={{ fontWeight: 600 }}>
                                            {coop.nome || "Não informado"}
                                        </td>

                                        <td>
                                            {coop.cnpj || "Não informado"}
                                        </td>

                                        <td>
                                            <span
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: "5px"
                                                }}
                                            >
                                                <Phone size={14} />

                                                {coop.telefone || "Não informado"}
                                            </span>
                                        </td>

                                        <td>
                                            {coop.cep
                                                ? formatarCEP(String(coop.cep))
                                                : "Não informado"}
                                        </td>

                                        <td>
                                            {coop.endereco || "Não informado"}
                                        </td>

                                        <td>
                                            {coop.bairro || "Não informado"}
                                        </td>

                                        <td>
                                            {coop.cidade || "Não informado"}
                                        </td>

                                        <td>
                                            {coop.estado || "Não informado"}
                                        </td>

                                        <td>
                                            {coop.anos_servico ?? 0} anos
                                        </td>

                                        <td>
                                            {coop.quantidade_associados ?? 0}
                                        </td>

                                        <td>
                                            {coop.capacidade_producao ?? "Não informado"}
                                        </td>

                                        <td>
                                            {coop.latitude ?? "Não informado"}
                                        </td>

                                        <td>
                                            {coop.longitude ?? "Não informado"}
                                        </td>

                                        <td>
                                            {coop.associados_masculino ?? 0}
                                        </td>

                                        <td>
                                            {coop.associados_feminino ?? 0}
                                        </td>

                                        <td>
                                            {coop.associados_pf ?? 0}
                                        </td>

                                        <td>
                                            {coop.associados_pj ?? 0}
                                        </td>

                                        <td>
                                            <button
                                                type="button"
                                                className="btn-danger"
                                                onClick={() =>
                                                    excluirCooperativa(
                                                        coop.id_cooperativa
                                                    )
                                                }
                                                title="Excluir cooperativa"
                                                style={{
                                                    background: "none",
                                                    border: "none",
                                                    cursor: "pointer",
                                                    color: "#dc2626"
                                                }}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </td>

                                    </tr>

                                ))
                            )}

                        </tbody>
                    </table>
                </div>
            )}

            {/* MODAL DE CADASTRO */}

            {modalAberto && (
                <div
                    className="modal-overlay"
                    style={{
                        position: "fixed",
                        inset: 0,
                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 1000,
                        padding: "15px"
                    }}
                >

                    <div
                        className="modal-content"
                        style={{
                            backgroundColor: "#fff",
                            padding: "24px",
                            borderRadius: "8px",
                            maxWidth: "850px",
                            width: "100%",
                            maxHeight: "90vh",
                            overflowY: "auto"
                        }}
                    >

                        {/* CABEÇALHO DO MODAL */}

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "20px"
                            }}
                        >
                            <h3>Cadastrar Nova Cooperativa</h3>

                            <button
                                type="button"
                                onClick={fecharModal}
                                style={{
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer"
                                }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* FORMULÁRIO */}

                        <form onSubmit={cadastrarCooperativa}>

                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                                    gap: "14px"
                                }}
                            >

                                {camposFormulario.map((campo) => (

                                    <div key={campo.name}>

                                        <label
                                            htmlFor={campo.name}
                                            style={{
                                                display: "block",
                                                marginBottom: "5px",
                                                fontWeight: 500
                                            }}
                                        >
                                            {campo.label}
                                        </label>

                                        <div
                                            style={{
                                                display: "flex",
                                                gap: "6px"
                                            }}
                                        >

                                            <input
                                                id={campo.name}
                                                type={campo.type}
                                                step={campo.step}
                                                name={campo.name}
                                                value={form[campo.name]}
                                                onChange={handleChange}
                                                required={campo.required || false}
                                                maxLength={
                                                    campo.name === "cnpj"
                                                        ? 18
                                                        : campo.name === "cep"
                                                            ? 9
                                                            : campo.name === "estado"
                                                                ? 2
                                                                : undefined
                                                }
                                                placeholder={campo.label}
                                                style={{
                                                    width: "100%",
                                                    flex: 1
                                                }}
                                            />

                                            {campo.name === "cnpj" && (
                                                <button
                                                    type="button"
                                                    className="btn-secondary"
                                                    onClick={consultarCNPJ}
                                                    disabled={consultandoCNPJ}
                                                    title="Consultar CNPJ"
                                                >
                                                    {consultandoCNPJ
                                                        ? "..."
                                                        : <Search size={16} />}
                                                </button>
                                            )}

                                            {campo.name === "cep" && (
                                                <button
                                                    type="button"
                                                    className="btn-secondary"
                                                    onClick={consultarCEP}
                                                    disabled={consultandoCEP}
                                                    title="Consultar CEP"
                                                >
                                                    {consultandoCEP
                                                        ? "..."
                                                        : <Search size={16} />}
                                                </button>
                                            )}

                                        </div>
                                    </div>
                                ))}

                            </div>

                            {/* BOTÕES */}

                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "flex-end",
                                    gap: "8px",
                                    marginTop: "24px"
                                }}
                            >

                                <button
                                    type="button"
                                    className="btn-secondary"
                                    onClick={fecharModal}
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="btn-primary"
                                >
                                    Salvar Cooperativa
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
            )}

        </div>
    );
}

export default Cooperativas;
