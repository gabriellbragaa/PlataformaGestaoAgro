import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url || "";
    const isLoginRoute = url.includes("/usuario/login");

    if (error?.response?.status === 401 && !isLoginRoute) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }

    return Promise.reject(error);
  },
);

// ============================================================
// Helper de erro: o FastAPI devolve 422 como lista e os demais
// erros como texto em error.response.data.detail
// ============================================================

export function mensagemErro(
  error,
  padrao = "Erro ao processar a solicitação.",
) {
  const detail = error?.response?.data?.detail;

  if (Array.isArray(detail)) {
    return detail
      .map((d) => `${d.campo || d.loc?.slice(-1)[0]}: ${d.erro || d.msg}`)
      .join("\n");
  }

  return detail || padrao;
}

// ============================================================
// CADASTROS EXISTENTES
// ============================================================

export const dashboardAPI = {
  resumo: () => api.get("/dashboard/resumo"),

  cooperativasMapa: () => api.get("/dashboard/cooperativas-mapa"),

  noticias: (tema = "agro", limite = 8) =>
    api.get("/dashboard/noticias", {
      params: { tema, limite },
    }),
};

export const usuarioAPI = {
  login: (cpf, senha) => api.post("/usuario/login", { cpf, senha }),
  logout: () => api.post("/usuario/logout"),
  perfil: () => api.get("/usuario/perfil"),
  criar: (dados) => api.post("/usuario", dados),
  atualizar: (id, dados) => api.put(`/usuario/${id}`, dados),
  buscar: (id) => api.get(`/usuario/${id}`),
  listar: () => api.get("/usuario"),
  excluir: (id) => api.delete(`/usuario/${id}`),
};

export const produtorAPI = {
  listar: () => api.get("/produtor"),
  buscar: (id) => api.get(`/produtor/${id}`),
  criar: (dados) => api.post("/produtor", dados),
  atualizar: (id, dados) => api.patch(`/produtor/${id}`, dados),
  excluir: (id) => api.delete(`/produtor/${id}`),
};

export const agricultoresAPI = {
  listar: () => api.get("/agricultor"),
  criar: (dados) => api.post("/agricultor", dados),
  excluir: (id) => api.delete(`/agricultor/${id}`),
};

export const pecuaristaAPI = {
  listar: () => api.get("/pecuarista"),
  criar: (dados) => api.post("/pecuarista", dados),
  excluir: (id) => api.delete(`/pecuarista/${id}`),
};

export const bovtraceAPI = {
  movimentacoes: (params = {}) => api.get("/bovtrace/transacoes", { params }),

  listarProtocolos: () => api.get("/bovtrace/protocolos"),

  listarRacas: () => api.get("/bovtrace/racas"),

  registrarTransacao: (dados) => api.post("/bovtrace/transacoes", dados),

  consultarTransacao: (token) => api.get(`/bovtrace/transacoes/${token}`),

  consultarTransito: (codigo) => api.get(`/bovtrace/transitos/${codigo}`),
};

export const empresaAPI = {
  listar: () => api.get("/empresa"),
  criar: (dados) => api.post("/empresa", dados),
  buscar: (id) => api.get(`/empresa/${id}`),
  atualizar: (id, dados) => api.put(`/empresa/${id}`, dados),
  excluir: (id) => api.delete(`/empresa/${id}`),
};

export const cooperativaAPI = {
  listar: () => api.get("/cooperativa"),
  criar: (dados) => api.post("/cooperativa", dados),
  buscar: (id) => api.get(`/cooperativa/${id}`),
  atualizar: (id, dados) => api.put(`/cooperativa/${id}`, dados),
  excluir: (id) => api.delete(`/cooperativa/${id}`),
  importar: (formData) =>
    api.post("/cooperativa/importar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  // Integração com o CAF (API do governo)
  situacaoCaf: (id) => api.get(`/cooperativa/${id}/situacao-caf`),
  atualizarCnpj: (id, cnpj) => api.patch(`/cooperativa/${id}/cnpj`, { cnpj }),
};

export const clienteAPI = {
  listar: () => api.get("/cliente"), // CORRIGIDO: era "/client"
  criar: (dados) => api.post("/cliente", dados),
  buscar: (id) => api.get(`/cliente/${id}`),
};

export const funcionarioAPI = {
  listar: () => api.get("/funcionario"),
  criar: (dados) => api.post("/funcionario", dados),
  buscar: (id) => api.get(`/funcionario/${id}`),
  atualizar: (id, dados) => api.patch(`/funcionario/${id}`, dados),
  excluir: (id) => api.delete(`/funcionario/${id}`),
};

export const recursoAPI = {
  listar: () => api.get("/recurso"),
  criar: (dados) => api.post("/recurso", dados),
  buscar: (id) => api.get(`/recurso/${id}`),
  atualizar: (id, dados) => api.put(`/recurso/${id}`, dados),
  excluir: (id) => api.delete(`/recurso/${id}`),
};

export const parceriaAPI = {
  listar: () => api.get("/parceria"),
  criar: (dados) => api.post("/parceria", dados),
};

export const produtoCooperativaAPI = {
  listar: () => api.get("/produto-cooperativa"),
  criar: (dados) => api.post("/produto-cooperativa", dados),
  buscar: (id) => api.get(`/produto-cooperativa/${id}`),
  atualizar: (id, dados) => api.put(`/produto-cooperativa/${id}`, dados),
  excluir: (id) => api.delete(`/produto-cooperativa/${id}`),
};

export const associadoAPI = {
  listar: () => api.get("/associado"),
  criar: (dados) => api.post("/associado", dados),
  buscar: (id) => api.get(`/associado/${id}`),
  atualizar: (id, dados) => api.put(`/associado/${id}`, dados),
  excluir: (id) => api.delete(`/associado/${id}`),
};

// ============================================================
// RF06 a RF10 - helper genérico
//   listar(params)  -> aceita filtros: listar({ id_safra: 3 })
//   atualizar       -> envia só os campos alterados
// ============================================================

const crud = (base) => ({
  listar: (params) => api.get(base, { params }),
  buscar: (id) => api.get(`${base}/${id}`),
  criar: (dados) => api.post(base, dados),
  atualizar: (id, dados) => api.put(`${base}/${id}`, dados),
  excluir: (id) => api.delete(`${base}/${id}`),
});

export const safrasAPI = crud("/safras"); // RF06
export const manejosAPI = crud("/manejos"); // RF06
export const insumosAPI = crud("/insumos"); // RF07
export const lotesAPI = crud("/lotes-insumo"); // RF07

// Movimentação é histórico: só criar e excluir (a exclusão desfaz o estoque)
const movBase = crud("/movimentacoes-insumo");
export const movInsumosAPI = {
  listar: movBase.listar,
  buscar: movBase.buscar,
  criar: movBase.criar,
  excluir: movBase.excluir,
}; // RF07

export const maquinasAPI = crud("/maquinas"); // RF08
export const usoMaquinasAPI = crud("/uso-maquinas"); // RF08
export const agendMaquinasAPI = crud("/agendamentos-maquinas"); // RF08
export const manutMaquinasAPI = crud("/manutencoes-maquinas"); // RF08
export const irrigacaoAPI = crud("/irrigacoes"); // RF09
export const recebimentosAPI = crud("/recebimentos"); // RF10

export default api;
