
import { useEffect, useState } from "react";
import {
    CloudSun,
    Droplets,
    Thermometer,
    Wind,
    CloudRain
} from "lucide-react";

import api from "../services/api";

export default function Clima() {
    const [clima, setClima] = useState(null);
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        async function carregarClima() {
            try {
                const resposta = await api.get("/dashboard/clima");
                setClima(resposta.data);
            } catch (error) {
                console.error(error);
                setErro("Não foi possível carregar o clima.");
            } finally {
                setCarregando(false);
            }
        }

        carregarClima();
    }, []);

    if (carregando) return <p>Carregando informações climáticas...</p>;
    if (erro) return <p>{erro}</p>;
    if (!clima) return null;

    return (
        <div className="clima-container">
            <div className="clima-atual">
                <div>
                    <h3>{clima.cidade}</h3>
                    <h1>
                        <Thermometer size={28} />
                        {clima.temperatura ?? "--"}°C
                    </h1>
                    <p>{clima.condicao}</p>
                </div>

                <CloudSun size={60} />
            </div>

            <div className="clima-indicadores">
                <div>
                    <Droplets />
                    <span>Umidade</span>
                    <strong>{clima.umidade ?? "--"}%</strong>
                </div>

                <div>
                    <Wind />
                    <span>Vento</span>
                    <strong>{clima.vento ?? "--"} km/h</strong>
                </div>

                <div>
                    <Thermometer />
                    <span>Sensação</span>
                    <strong>{clima.sensacao ?? "--"}°C</strong>
                </div>
            </div>

            <h3>Previsão dos próximos dias</h3>

            <div className="previsao-lista">
                {clima.previsao?.map((dia) => (
                    <div className="previsao-item" key={dia.data}>
                        <strong>{dia.data}</strong>
                        <CloudRain />
                        <span>{dia.condicao}</span>
                        <span>
                            {dia.temp_min}°C / {dia.temp_max}°C
                        </span>
                        <small>Chuva: {dia.chuva ?? "--"}%</small>
                    </div>
                ))}
            </div>
        </div>
    );
}
