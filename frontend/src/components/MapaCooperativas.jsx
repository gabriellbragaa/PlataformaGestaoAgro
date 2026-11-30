import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

import api from "../services/api";

// Corrige o ícone padrão do Leaflet, que quebra com o Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

// Produtores: bolinha laranja (cooperativas continuam com o pino azul padrão)
const iconeProdutor = L.divIcon({
    className: "",
    html: `<div style="width:18px;height:18px;border-radius:50%;background:#ea580c;border:3px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5)"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
});

const CACHE_KEY = "geo_cache_v2";
const CENTRO_PADRAO = [-5.2, -39.3]; // Ceará
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ============================================================
// REGIÕES DO CEARÁ (por coordenadas)
// ============================================================

const REGIOES = ["Norte", "Sul", "Leste", "Oeste", "Centro"];

function regiaoDe(lat, lng) {
    // Fora do Ceará
    if (lat > -2.7 || lat < -7.9 || lng < -41.5 || lng > -37.2) return "Outras";

    if (lat > -4.0) return "Norte";   // litoral norte, Fortaleza, Sobral...
    if (lat < -6.5) return "Sul";     // Cariri, Iguatu, Icó...
    if (lng < -40.2) return "Oeste";  // Crateús, Ibiapaba...
    if (lng > -38.4) return "Leste";  // Jaguaribe, Aracati, Russas...
    return "Centro";                  // Sertão Central: Quixadá, Canindé...
}

// ============================================================
// GEOCODIFICAÇÃO
// ============================================================

function lerCache() {
    try {
        return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
    } catch {
        return {};
    }
}

function salvarCache(cache) {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {
        /* sem espaço ou bloqueado: segue sem cache */
    }
}

async function geocodificar(consulta) {
    const url =
        "https://nominatim.openstreetmap.org/search?format=json&limit=1" +
        `&countrycodes=br&q=${encodeURIComponent(consulta)}`;

    const resp = await fetch(url, { headers: { Accept: "application/json" } });
    if (!resp.ok) throw new Error("Falha na geocodificação.");

    const dados = await resp.json();
    return dados[0]
        ? { lat: Number(dados[0].lat), lng: Number(dados[0].lon) }
        : null;
}

// Cooperativa: tenta o endereço completo; se falhar, usa só cidade e estado
function candidatasCooperativa(c) {
    const lista = [];
    if (c.endereco && c.cidade) {
        lista.push(
            [c.endereco, c.bairro, c.cidade, c.estado, "Brasil"]
                .filter(Boolean)
                .join(", ")
        );
    }
    lista.push([c.cidade, c.estado, "Brasil"].filter(Boolean).join(", "));
    return lista;
}

// Produtor: só tem "endereco". Tenta completo e vai tirando as primeiras
// partes (separadas por vírgula ou hífen) até sobrar só a cidade.
function candidatasProdutor(p) {
    const end = (p.endereco || "").trim();
    if (!end) return [];

    const partes = end.split(/[,;]|\s-\s/).map((s) => s.trim()).filter(Boolean);
    const lista = [];
    for (let i = 0; i < partes.length; i++) {
        const trecho = partes.slice(i).join(", ");
        lista.push(`${trecho}, Ceará, Brasil`);
    }
    return [...new Set(lista)];
}

const rotuloTipo = (t) =>
    t ? t.charAt(0).toUpperCase() + t.slice(1) : "Produtor";

// Enquadra o mapa para mostrar todos os marcadores visíveis
function AjustarVista({ pontos }) {
    const map = useMap();

    useEffect(() => {
        if (pontos.length === 0) return;
        if (pontos.length === 1) {
            map.setView([pontos[0].lat, pontos[0].lng], 12);
            return;
        }
        map.fitBounds(
            L.latLngBounds(pontos.map((p) => [p.lat, p.lng])),
            { padding: [40, 40], maxZoom: 12 }
        );
    }, [pontos, map]);

    return null;
}

// ============================================================
// COMPONENTE
// ============================================================

export default function MapaCooperativas() {
    const [pontos, setPontos] = useState([]);
    const [total, setTotal] = useState(0);
    const [processadas, setProcessadas] = useState(0);
    const [erro, setErro] = useState(null);
    const [mostrarCoops, setMostrarCoops] = useState(true);
    const [mostrarProds, setMostrarProds] = useState(true);
    const [regiao, setRegiao] = useState("Todas");

    useEffect(() => {
        let cancelado = false;

        async function carregar() {
            try {
                // Produtores falhando não derruba o mapa das cooperativas
                const [rCoops, rProds] = await Promise.allSettled([
                    api.get("/cooperativa/cooperativas-mapa"),
                    api.get("/produtor"),
                ]);
                if (cancelado) return;

                if (rCoops.status === "rejected" && rProds.status === "rejected") {
                    throw rCoops.reason;
                }

                const coops = rCoops.status === "fulfilled" ? rCoops.value.data : [];
                const prods = rProds.status === "fulfilled" ? rProds.value.data : [];

                if (rCoops.status === "rejected") {
                    setErro("Não foi possível carregar as cooperativas.");
                } else if (rProds.status === "rejected") {
                    setErro("Não foi possível carregar os produtores.");
                }

                const itens = [
                    ...coops.map((c) => ({
                        categoria: "cooperativa",
                        chave: `coop-${c.id}`,
                        dados: c,
                        consultas: candidatasCooperativa(c),
                    })),
                    ...(Array.isArray(prods) ? prods : []).map((p) => ({
                        categoria: "produtor",
                        chave: `prod-${p.id_produtor}`,
                        dados: p,
                        consultas: candidatasProdutor(p),
                    })),
                ];

                setTotal(itens.length);

                const cache = lerCache();
                const encontrados = [];
                let consultouRede = false;

                for (const item of itens) {
                    if (cancelado) return;

                    let coord = null;

                    for (const consulta of item.consultas) {
                        if (consulta in cache) {
                            coord = cache[consulta] || null;
                        } else {
                            // Nominatim permite no máximo 1 requisição por segundo
                            if (consultouRede) await espera(1100);
                            try {
                                coord = await geocodificar(consulta);
                                cache[consulta] = coord || false;
                                salvarCache(cache);
                            } catch {
                                coord = null;
                            }
                            consultouRede = true;
                        }
                        if (coord) break;
                    }

                    if (coord) {
                        encontrados.push({
                            ...item.dados,
                            ...coord,
                            categoria: item.categoria, // depois do spread: não é sobrescrito
                            chave: item.chave,
                            regiao: regiaoDe(coord.lat, coord.lng),
                        });
                        setPontos([...encontrados]);
                    }
                    setProcessadas((n) => n + 1);
                }
            } catch (e) {
                if (!cancelado) {
                    setErro(
                        e.response?.data?.detail ||
                        "Não foi possível carregar os dados do mapa."
                    );
                }
            }
        }

        carregar();
        return () => {
            cancelado = true;
        };
    }, []);

    const localizando = total > 0 && processadas < total;

    // Pontos que passam nos filtros de tipo (usado para contar por região)
    const porTipo = useMemo(
        () =>
            pontos.filter(
                (p) =>
                    (p.categoria === "cooperativa" && mostrarCoops) ||
                    (p.categoria === "produtor" && mostrarProds)
            ),
        [pontos, mostrarCoops, mostrarProds]
    );

    const contagemRegiao = useMemo(() => {
        const c = { Todas: porTipo.length };
        porTipo.forEach((p) => {
            c[p.regiao] = (c[p.regiao] || 0) + 1;
        });
        return c;
    }, [porTipo]);

    const visiveis = useMemo(
        () => (regiao === "Todas" ? porTipo : porTipo.filter((p) => p.regiao === regiao)),
        [porTipo, regiao]
    );

    const qtdCoops = pontos.filter((p) => p.categoria === "cooperativa").length;
    const qtdProds = pontos.filter((p) => p.categoria === "produtor").length;

    // "Outras" só aparece se existir algum ponto fora do Ceará
    const botoesRegiao = [
        "Todas",
        ...REGIOES,
        ...(pontos.some((p) => p.regiao === "Outras") ? ["Outras"] : []),
    ];

    return (
        <div>
            {erro && <p style={{ color: "#dc2626" }}>{erro}</p>}

            {/* LEGENDA / FILTROS DE TIPO */}
            <div
                style={{
                    display: "flex",
                    gap: 16,
                    flexWrap: "wrap",
                    alignItems: "center",
                    margin: "0 0 8px",
                    fontSize: 14,
                }}
            >
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                        type="checkbox"
                        checked={mostrarCoops}
                        onChange={(e) => setMostrarCoops(e.target.checked)}
                    />
                    <img src={markerIcon} alt="" style={{ height: 20 }} />
                    Cooperativas ({qtdCoops})
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input
                        type="checkbox"
                        checked={mostrarProds}
                        onChange={(e) => setMostrarProds(e.target.checked)}
                    />
                    <span
                        style={{
                            width: 14,
                            height: 14,
                            borderRadius: "50%",
                            background: "#ea580c",
                            border: "2px solid #fff",
                            boxShadow: "0 0 0 1px #9a3412",
                            display: "inline-block",
                        }}
                    />
                    Produtores ({qtdProds})
                </label>
            </div>

            {/* FILTRO DE REGIÃO */}
            <div
                style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    margin: "0 0 10px",
                }}
            >
                {botoesRegiao.map((r) => {
                    const ativo = regiao === r;
                    return (
                        <button
                            key={r}
                            type="button"
                            onClick={() => setRegiao(r)}
                            style={{
                                padding: "6px 12px",
                                borderRadius: 999,
                                fontSize: 13,
                                cursor: "pointer",
                                border: "1px solid #166534",
                                background: ativo ? "#166534" : "transparent",
                                color: ativo ? "#fff" : "inherit",
                            }}
                        >
                            {r} ({contagemRegiao[r] || 0})
                        </button>
                    );
                })}
            </div>

            {localizando && (
                <p style={{ margin: "0 0 8px", fontSize: 14, opacity: 0.8 }}>
                    Localizando no mapa… {processadas}/{total}
                </p>
            )}

            <div
                style={{
                    height: 420,
                    borderRadius: 12,
                    overflow: "hidden",
                    isolation: "isolate", // mantém o mapa abaixo de menus e modais
                }}
            >
                <MapContainer
                    center={CENTRO_PADRAO}
                    zoom={7}
                    scrollWheelZoom={false}
                    style={{ height: "100%", width: "100%" }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <AjustarVista pontos={visiveis} />

                    {visiveis.map((p) =>
                        p.categoria === "produtor" ? (
                            <Marker key={p.chave} position={[p.lat, p.lng]} icon={iconeProdutor}>
                                <Popup>
                                    <strong>{p.nome}</strong>
                                    <br />
                                    {rotuloTipo(p.tipo)} · Região {p.regiao}
                                    {p.endereco ? <><br />{p.endereco}</> : null}
                                </Popup>
                            </Marker>
                        ) : (
                            <Marker key={p.chave} position={[p.lat, p.lng]}>
                                <Popup>
                                    <strong>{p.nome}</strong>
                                    <br />
                                    Cooperativa · Região {p.regiao}
                                    <br />
                                    {p.cidade}
                                    {p.estado ? ` - ${p.estado}` : ""}
                                </Popup>
                            </Marker>
                        )
                    )}
                </MapContainer>
            </div>

            {total > 0 && !localizando && (
                <p style={{ margin: "8px 0 0", fontSize: 14, opacity: 0.8 }}>
                    {pontos.length} de {total} localizados no mapa
                    {regiao !== "Todas" ? ` · exibindo região ${regiao}: ${visiveis.length}` : ""}.
                </p>
            )}
        </div>
    );
}