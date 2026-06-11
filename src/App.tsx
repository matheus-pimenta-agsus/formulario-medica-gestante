import { supabase } from "./supabaseClient";
import { useState, useEffect } from "react";

// Substitua o import simples por este formato no topo do App.tsx no CodeSandbox:
// @ts-ignore
import html2pdf from "html2pdf.js";

const TOTAL_ETAPAS = 2;

const handleBaixarPDF = () => {
  // Captura o elemento do relatório
  const elemento = document.getElementById("relatorio-conteudo");

  if (!elemento) return;

  // Seleciona temporariamente os botões para não saírem dentro do PDF baixado
  const botoes = elemento.querySelector(".no-print-area") as HTMLElement;
  if (botoes) botoes.style.display = "none";

  // Configurações do PDF automático
  const opcoes = {
    margin: [15, 15, 15, 15], // Margens internas do documento (topo, esquerda, inferior, direita)
    filename: `Relatorio_Adesao_${Date.now()}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, letterRendering: true }, // Escala 2 garante alta definição nos textos
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
  };

  // Executa a geração do PDF e inicia o download automático
  html2pdf()
    .set(opcoes)
    .from(elemento)
    .save()
    .then(() => {
      // Restaura a exibição dos botões na tela após o término do download
      if (botoes) botoes.style.display = "flex";
    });
};

const estadoInicialForm = {
  nomeMedicaGestante: "",
  tipoVinculoMedica: "",
  dataInicioGestacao: "",
  dataPrevistaParto: "",
  cnesUbs: "",
  ineEquipe: "",
  populacaoCadastrada: "",
  utilizaPecEsus: "",
  linkAcessoPec: "",
  localAtendimento: "",
  compNotebook: false,
  webcamMic: false,
  internetMedica: false,
  ambientePrivativoMedica: false,
  mobiliarioErgonomico: false,
  acessoProntuario: false,
  certificadoDigital: false,
  canalComunicacao: false,
  estruturaApoio: false,
  recursosMateriais: false,
  espacoAdequado: false,
  equipamentosTecnologicos: false,
  conexaoInternet: false,
  equipeRetaguarda: false,
  responsavelTecnico: false,
  eSusPecVersion: false,
  assinaturaDigital: false,
  fluxosDefinidos: false,
  equipeMinima: false,
};

export default function App() {
  const [etapaFormulario, setEtapaFormulario] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [progresso, setProgresso] = useState(0);
  const [form, setForm] = useState(estadoInicialForm);

  // Mapeamento de rótulos para o Relatório Final (Atualizado para versão 5.4.36)
  const labelsChecklist: Record<string, string> = {
    compNotebook:
      "COMPUTADOR OU NOTEBOOK: Equipamento em perfeitas condições de uso, com processador que suporte os sistemas e navegador de internet.",
    webcamMic:
      "WEBCAM E MICROFONE: Câmera e microfone integrados ou externos em pleno funcionamento para chamadas de vídeo.",
    internetMedica:
      "CONEXÃO DE INTERNET: Acesso estável à internet com velocidade suficiente para transmissão de áudio e vídeo sem interrupções.",
    ambientePrivativoMedica:
      "AMBIENTE PRIVATIVO: Local silencioso, com boa iluminação e que garanta o sigilo e a privacidade durante os atendimentos.",
    mobiliarioErgonomico:
      "MOBILIÁRIO ERGONÔMICO: Cadeira e mesa adequadas que proporcionem conforto e ergonomia necessários para a médica gestante.",
    acessoProntuario:
      "ACESSO AO PRONTUÁRIO (E-SUS PEC): Instalação e garantia de acesso ao e-SUS PEC ou prontuário eletrônico utilizado pelo município.",
    certificadoDigital:
      "CERTIFICADO DIGITAL / ASSINATURA: Certificado digital válido para assinatura eletrônica de prescrições, laudos e atestados.",
    canalComunicacao:
      "TELEFONE OU CANAL DE COMUNICAÇÃO: Aparelho telefônico ou canal de comunicação ágil com a equipe de retaguarda da UBS.",
    estruturaApoio:
      "ESTRUTURA DE APOIO LOCAL: Rede de serviços de saúde disponível para dar suporte aos casos que necessitem de atendimento presencial ou encaminhamento.",
    recursosMateriais:
      "RECURSOS MATERIAIS E INSUMOS MÉDICOS: Equipamentos suficientes para acolhimento e triagem de pacientes pela equipe de enfermagem, conforme previsto pela PNAB.",
    espacoAdequado:
      "ESPAÇO ADEQUADO: Sala ou área na UBS que garanta privacidade e sigilo de informações durante as teleconsultas médicas, preferencialmente o consultório médico.",
    equipamentosTecnologicos:
      "EQUIPAMENTOS TECNOLÓGICOS: 01 computador com capacidade de transmissão de áudio e vídeo, 01 impressora, 01 telefone fixo e 01 aparelho móvel com conexão internet para chamadas de áudio e vídeo.",
    conexaoInternet:
      "CONEXÃO DE INTERNET: Acesso a internet fixa ou via satélite com velocidade mínima de 30 Mbps e sem limite de dados.",
    equipeRetaguarda:
      "EQUIPE DE RETAGUARDA: Existência de uma segunda eSF completa no município para apoio à equipe em atendimento médico remoto, caso necessário.",
    responsavelTecnico:
      "RESPONSÁVEL TÉCNICO: Presença de um responsável técnico ou gerente de unidade, vinculado à eSF que receberá o projeto.",
    eSusPecVersion:
      "E-SUS PEC APS: Utilização da versão 5.4.36 ou superior do e-SUS PEC APS.",
    assinaturaDigital:
      "ACEITAÇÃO DE ASSINATURA DIGITAL: Por parte de outros setores e serviços vinculados á Secretaria Municipal de Saúde.",
    fluxosDefinidos:
      "FLUXOS DEFINIDOS: Estabelecimento de fluxos claros de encaminhamento para casos que exigem cuidados além da teleconsulta.",
    equipeMinima:
      "EQUIPE MÍNIMA: Equipe eSF com ausência somente do profissional médico. Composta por no mínimo: Enfermeiro, Técnico de Enfermagem e Agente(s) Comunitário(s) de Saúde.",
  };

  useEffect(() => {
    setProgresso(Math.round((etapaFormulario / (TOTAL_ETAPAS - 1)) * 100));
  }, [etapaFormulario]);

  useEffect(() => {
    if (form.dataInicioGestacao) {
      const dataInicio = new Date(form.dataInicioGestacao);
      dataInicio.setDate(dataInicio.getDate() + 280);
      setForm((prev) => ({
        ...prev,
        dataPrevistaParto: dataInicio.toISOString().split("T")[0],
      }));
    }
  }, [form.dataInicioGestacao]);

  function validarEtapa() {
    const novosErros: Record<string, string> = {};

    if (etapaFormulario === 0) {
      if (!form.utilizaPecEsus) {
        novosErros.utilizaPecEsus = "Selecione uma opção";
      } else if (form.utilizaPecEsus === "Sim" && !form.linkAcessoPec.trim()) {
        novosErros.linkAcessoPec = "Insira o link de acesso";
      }

      if (!form.nomeMedicaGestante.trim())
        novosErros.nomeMedicaGestante = "Obrigatório";
      if (!form.tipoVinculoMedica)
        novosErros.tipoVinculoMedica = "Selecione uma opção";
      if (!form.dataInicioGestacao)
        novosErros.dataInicioGestacao = "Obrigatório";

      if (!form.cnesUbs.trim()) {
        novosErros.cnesUbs = "Obrigatório";
      } else if (form.cnesUbs.length !== 7) {
        novosErros.cnesUbs =
          "O CNES deve conter exatamente 7 dígitos numéricos";
      }

      if (!form.ineEquipe.trim()) {
        novosErros.ineEquipe = "Obrigatório";
      } else if (form.ineEquipe.length !== 10) {
        novosErros.ineEquipe =
          "O INE deve conter exatamente 10 dígitos numéricos";
      }

      if (!form.populacaoCadastrada.trim())
        novosErros.populacaoCadastrada = "Obrigatório";

      if (!form.localAtendimento) {
        novosErros.localAtendimento =
          "Selecione o local de realização dos atendimentos";
      }
    }

    setErrors(novosErros);
    return Object.keys(novosErros).length === 0;
  }

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    if (type === "checkbox") setForm({ ...form, [name]: checked });
    else if (name === "cnesUbs" || name === "ineEquipe") {
      const apenasNumeros = value
        .replace(/\D/g, "")
        .substring(0, name === "cnesUbs" ? 7 : 10);
      setForm({ ...form, [name]: apenasNumeros });
    } else if (name === "populacaoCadastrada") {
      setForm({ ...form, [name]: value.replace(/\D/g, "") });
    } else setForm({ ...form, [name]: value });
  };

  const avancar = () => {
    if (validarEtapa()) setEtapaFormulario(etapaFormulario + 1);
  };
  const voltar = () => setEtapaFormulario(etapaFormulario - 1);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    if (!validarEtapa()) return;
    setEnviando(true);

    const dadosParaSalvar = {
      utilizaPecEsus: form.utilizaPecEsus,
      linkAcessoPec: form.utilizaPecEsus === "Sim" ? form.linkAcessoPec : null,
      nomeMedicaGestante: form.nomeMedicaGestante,
      tipoVinculoMedica: form.tipoVinculoMedica,
      dataInicioGestacao: form.dataInicioGestacao,
      dataPrevistaParto: form.dataPrevistaParto,
      cnesUbs: form.cnesUbs,
      ineEquipe: form.ineEquipe,
      populacaoCadastrada: form.populacaoCadastrada,
      localAtendimento: form.localAtendimento,
      compNotebook: form.compNotebook,
      webcamMic: form.webcamMic,
      internetMedica: form.internetMedica,
      ambientePrivativoMedica: form.ambientePrivativoMedica,
      mobiliarioErgonomico: form.mobiliarioErgonomico,
      acessoProntuario: form.acessoProntuario,
      certificadoDigital: form.certificadoDigital,
      canalComunicacao: form.canalComunicacao,
      estruturaApoio: form.estruturaApoio,
      recursosMateriais: form.recursosMateriais,
      espacoAdequado: form.espacoAdequado,
      equipamentosTecnologicos: form.equipamentosTecnologicos,
      conexaoInternet: form.conexaoInternet,
      equipeRetaguarda: form.equipeRetaguarda,
      responsavelTecnico: form.responsavelTecnico,
      eSusPecVersion: form.eSusPecVersion,
      assinaturaDigital: form.assinaturaDigital,
      fluxosDefinidos: form.fluxosDefinidos,
      equipeMinima: form.equipeMinima,
    };

    const { error } = await supabase
      .from("adesoes_medicas")
      .insert([dadosParaSalvar]);

    setEnviando(false);
    if (error) alert("Erro ao salvar os dados: " + error.message);
    else setEnviado(true);
  };

  const styles = {
    body: {
      fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      backgroundColor: "#f0f6f9",
      minHeight: "100vh",
      padding: "40px 20px",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      boxSizing: "border-box" as const,
    },
    card: {
      backgroundColor: "#ffffff",
      borderRadius: "16px",
      boxShadow: "0 10px 30px rgba(1, 97, 133, 0.08)",
      width: "100%",
      maxWidth: "750px",
      padding: "40px",
      boxSizing: "border-box" as const,
    },
    header: {
      marginBottom: "32px",
      borderBottom: "2px solid #e5e5e5",
      paddingBottom: "20px",
    },
    title: {
      color: "#016185",
      fontSize: "26px",
      fontWeight: "700",
      lineHeight: "1.3",
      margin: "0 0 10px 0",
    },
    label: {
      display: "block",
      fontSize: "15px",
      fontWeight: "600",
      color: "#4a4a4a",
      marginBottom: "10px",
      marginTop: "24px",
    },
    input: {
      width: "100%",
      padding: "14px 16px",
      fontSize: "15px",
      border: "1px solid #e5e5e5",
      borderRadius: "8px",
      backgroundColor: "#f9fbfb",
      color: "#4a4a4a",
      outline: "none",
      boxSizing: "border-box" as const,
    },
    radioGroup: {
      display: "flex",
      flexDirection: "column" as const,
      gap: "12px",
      marginTop: "10px",
      marginBottom: "20px",
    },
    radioRowGroup: {
      display: "flex",
      flexDirection: "row" as const,
      gap: "24px",
      marginTop: "10px",
      marginBottom: "20px",
      flexWrap: "wrap" as const,
    },
    radioLabel: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      fontSize: "15px",
      color: "#4a4a4a",
      cursor: "pointer",
    },
    checkboxContainer: {
      display: "flex",
      alignItems: "flex-start",
      gap: "12px",
      padding: "12px 16px",
      borderRadius: "8px",
      backgroundColor: "#f9fbfb",
      border: "1px solid #e5e5e5",
      marginBottom: "10px",
      cursor: "pointer",
    },
    buttonPrimary: {
      backgroundColor: "#00a79d",
      color: "#ffffff",
      padding: "14px 32px",
      border: "none",
      borderRadius: "8px",
      fontSize: "16px",
      fontWeight: "600",
      cursor: "pointer",
      boxShadow: "0 4px 12px rgba(0, 167, 157, 0.2)",
    },
    buttonSecondary: {
      backgroundColor: "transparent",
      color: "#016185",
      padding: "14px 28px",
      border: "1px solid #016185",
      borderRadius: "8px",
      fontSize: "16px",
      fontWeight: "600",
      cursor: "pointer",
    },

    error: {
      color: "#fe5558",
      fontSize: "13px",
      fontWeight: "500",
      display: "block",
      marginTop: "6px",
    },

    logoContainer: {
    display: "flex",
    justifyContent: "space-between", // Coloca uma logo na esquerda e outra na direita
    alignItems: "center",
    // --- MODIFICADO: Trocamos margem inferior por margem superior para espaçamento correto no fim do card ---
    marginTop: "30px", // Espaço acima das logos
    marginBottom: "10px", // Pequeno espaço final
    gap: "20px",
    padding: "0 10px",
    },
  
  // --- ADICIONADO: Novo estilo específico para a logo do AGSUS ---
  logoAgsus: {
    maxHeight: "60px", // Mantém o tamanho original
    width: "auto",
    objectFit: "contain" as const,
    },
  
  // --- ADICIONADO: Novo estilo específico e maior para a logo do SUS/MS ---
  logoSus: {
    maxHeight: "130px", // --- MODIFICADO: Aumentamos o tamanho de 60px para 100px ---
    width: "auto",
    objectFit: "contain" as const,
    },
  };

  if (enviado) {
    const marcados = Object.keys(labelsChecklist).filter(
      (key) => (form as any)[key] === true
    );
    const pendentes = Object.keys(labelsChecklist).filter(
      (key) => (form as any)[key] === false
    );

    return (
      <div style={styles.body}>
        {/* REGRAS CSS ANTI-CORTE EXCLUSIVAS PARA O MOTOR RENDERIZADOR DO HTML2PDF */}
        <style>{`
          .pdf-avoid-break { page-break-inside: avoid !important; break-inside: avoid !important; }
          .pdf-item-li { page-break-inside: avoid !important; break-inside: avoid !important; margin-bottom: 8px; }
          ul { list-style-position: inside; padding-left: 5px; }
        `}</style>

        <div
          id="relatorio-conteudo"
          style={{ ...styles.card, maxWidth: "800px", padding: "30px" }}
        >
          <div
            className="pdf-avoid-break"
            style={{ textAlign: "center", marginBottom: "30px" }}
          >
            <span style={{ fontSize: "50px" }}>📋</span>
            <h1 style={{ ...styles.title, color: "#016185", fontSize: "28px" }}>
              Relatório de Adesão à Estratégia
            </h1>
            <p style={{ color: "#666" }}>
              Adesão processada com sucesso. Abaixo constam os dados registrados
              e o diagnóstico de infraestrutura estrutural.
            </p>
          </div>

          <div
            className="pdf-avoid-break"
            style={{
              background: "#f9f9f9",
              padding: "20px",
              borderRadius: "15px",
              marginBottom: "30px",
              border: "1px solid #eee",
            }}
          >
            <h3
              style={{ color: "#016185", marginTop: 0, marginBottom: "15px" }}
            >
              Informações Gerais
            </h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                fontSize: "15px",
                color: "#444",
              }}
            >
              <div style={{ gridColumn: "1 / span 2" }}>
                <strong>Médica Gestante:</strong> {form.nomeMedicaGestante}
              </div>
              <div>
                <strong>Tipo de Vínculo:</strong> {form.tipoVinculoMedica}
              </div>
              <div>
                <strong>Utiliza PEC E-SUS APS?</strong> {form.utilizaPecEsus}{" "}
                {form.utilizaPecEsus === "Sim" && `(${form.linkAcessoPec})`}
              </div>
              <div>
                <strong>CNES da UBS:</strong> {form.cnesUbs}
              </div>
              <div>
                <strong>INE da Equipe:</strong> {form.ineEquipe}
              </div>
              <div>
                <strong>População Cadastrada:</strong>{" "}
                {form.populacaoCadastrada}
              </div>
              <div style={{ gridColumn: "1 / span 2" }}>
                <strong>Local de Atendimento da Médica:</strong>{" "}
                {form.localAtendimento}
              </div>
              <div style={{ gridColumn: "1 / span 2" }}>
                <strong>Data de Previsão de Encerramento da Gestação:</strong>{" "}
                {form.dataPrevistaParto
                  ? new Date(form.dataPrevistaParto).toLocaleDateString(
                      "pt-BR",
                      { timeZone: "UTC" }
                    )
                  : "Não informada"}
              </div>
            </div>
          </div>

          <div className="pdf-avoid-break" style={{ marginBottom: "25px" }}>
            <h3
              style={{
                color: "#2e7d32",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              ✅ Estrutura / Maquinário Disponível ({marcados.length})
            </h3>
            {marcados.length === 0 ? (
              <p
                style={{
                  color: "#888",
                  fontStyle: "italic",
                  paddingLeft: "10px",
                }}
              >
                Nenhum item marcado disponível no momento.
              </p>
            ) : (
              <ul style={{ color: "#333", lineHeight: "1.6" }}>
                {marcados.map((key) => (
                  <li className="pdf-item-li" key={key}>
                    {labelsChecklist[key]}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pdf-avoid-break" style={{ marginBottom: "35px" }}>
            <h3
              style={{
                color: "#fe5558",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              ⚠️ Itens Pendentes de Adequação ({pendentes.length})
            </h3>
            {pendentes.length === 0 ? (
              <p
                style={{
                  color: "#2e7d32",
                  fontWeight: "600",
                  paddingLeft: "10px",
                }}
              >
                Excelente! Todos os requisitos estão prontos e adequados.
              </p>
            ) : (
              <ul style={{ color: "#555", lineHeight: "1.6" }}>
                {pendentes.map((key) => (
                  <li className="pdf-item-li" key={key}>
                    <span style={{ color: "#fe5558", fontWeight: "bold" }}>
                      [Pendente]
                    </span>{" "}
                    {labelsChecklist[key]}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div
            className="no-print-area"
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "15px",
              flexWrap: "wrap",
              marginTop: "20px",
            }}
          >
            <button
              onClick={() => {
                setForm(estadoInicialForm);
                setErrors({});
                setEnviado(false);
                setEtapaFormulario(0);
              }}
              style={styles.buttonPrimary}
            >
              Nova Adesão
            </button>
            <button
              onClick={handleBaixarPDF}
              style={{
                backgroundColor: "#016185",
                color: "#ffffff",
                padding: "12px 30px",
                border: "none",
                borderRadius: "10px",
                fontSize: "16px",
                fontWeight: "bold",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              💾 Baixar Extrato em PDF
            </button>
          </div>
          <div style={styles.logoContainer}>
            <img src="/logo_agsus.png" alt="Logo AGSUS" style={styles.logoAgsus} />
            <img src="/logo_sus_ms.png" alt="Logo SUS Ministério da Saúde" style={styles.logoSus} />
          </div>
        </div>
      </div>
    );
  }

  const secoes = [
    // ETAPA 0: Dados da Médica Gestante e Vinculação + Ambiente Remoto
    <div key="etapa0">
      <h2
        style={{
          color: "#00a79d",
          borderBottom: "1px solid #eee",
          paddingBottom: "10px",
          marginBottom: "20px",
        }}
      >
        Dados da Médica Gestante e Vinculação
      </h2>

      <label style={{ ...styles.label, marginTop: "0px", marginBottom: "5px" }}>
        1. Seu município utiliza <em>PEC</em> E-SUS APS? *
      </label>
      <div style={styles.radioRowGroup}>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="utilizaPecEsus"
            value="Sim"
            checked={form.utilizaPecEsus === "Sim"}
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Sim</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="utilizaPecEsus"
            value="Não"
            checked={form.utilizaPecEsus === "Não"}
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Não</span>
        </label>
      </div>

      {form.utilizaPecEsus === "Sim" && (
        <div style={{ marginTop: "-15px", marginBottom: "20px" }}>
          <label
            style={{
              ...styles.label,
              fontSize: "14px",
              fontWeight: "normal",
              marginTop: "10px",
            }}
          >
            Insira o link de acesso *
          </label>
          <input
            style={styles.input}
            type="text"
            name="linkAcessoPec"
            value={form.linkAcessoPec}
            onChange={handleChange}
            placeholder="https://pec.municipio.gov.br..."
          />
          {errors.linkAcessoPec && (
            <span style={styles.error}>{errors.linkAcessoPec}</span>
          )}
        </div>
      )}
      {errors.utilizaPecEsus && (
        <span
          style={{ ...styles.error, marginTop: "-15px", marginBottom: "25px" }}
        >
          {errors.utilizaPecEsus}
        </span>
      )}

      <label style={styles.label}>2. Nome completo da médica Gestante *</label>
      <input
        style={styles.input}
        type="text"
        name="nomeMedicaGestante"
        value={form.nomeMedicaGestante}
        onChange={handleChange}
        placeholder="Nome completo da médica"
      />
      {errors.nomeMedicaGestante && (
        <span style={styles.error}>{errors.nomeMedicaGestante}</span>
      )}

      <label style={{ ...styles.label, marginBottom: "5px" }}>
        3. Tipo de vínculo *
      </label>
      <div style={styles.radioGroup}>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="tipoVinculoMedica"
            value="Servidora Pública Municipal/Distrital"
            checked={
              form.tipoVinculoMedica === "Servidora Pública Municipal/Distrital"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Servidora Pública Municipal/Distrital</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="tipoVinculoMedica"
            value="CLT"
            checked={form.tipoVinculoMedica === "CLT"}
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>CLT</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="tipoVinculoMedica"
            value="Programa de Provimento - Mais Médicos"
            checked={
              form.tipoVinculoMedica === "Programa de Provimento - Mais Médicos"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Programa de Provimento - Mais Médicos</span>
        </label>
      </div>
      {errors.tipoVinculoMedica && (
        <span
          style={{ ...styles.error, marginTop: "-15px", marginBottom: "25px" }}
        >
          {errors.tipoVinculoMedica}
        </span>
      )}

      <label style={styles.label}>4. Data do início da gestação *</label>
      <input
        style={styles.input}
        type="date"
        name="dataInicioGestacao"
        value={form.dataInicioGestacao}
        onChange={handleChange}
      />
      {errors.dataInicioGestacao && (
        <span style={styles.error}>{errors.dataInicioGestacao}</span>
      )}

      <label style={styles.label}>
        5. Data de Previsão de Encerramento da Gestação (Cálculo Automático)
      </label>
      <input
        type="date"
        name="dataPrevistaParto"
        value={form.dataPrevistaParto}
        readOnly
        style={{
          ...styles.input,
          backgroundColor: "#f9f9f9",
          cursor: "not-allowed",
        }}
      />

      <label style={styles.label}>
        6. Cadastro Nacional de Estabelecimento de Saúde (CNES) *
      </label>
      <input
        style={styles.input}
        type="text"
        name="cnesUbs"
        value={form.cnesUbs}
        onChange={handleChange}
        placeholder="Digite os 7 números do CNES"
      />
      {errors.cnesUbs && <span style={styles.error}>{errors.cnesUbs}</span>}

      <label style={styles.label}>
        7. Identificador Nacional de Equipe (INE) *
      </label>
      <input
        style={styles.input}
        type="text"
        name="ineEquipe"
        value={form.ineEquipe}
        onChange={handleChange}
        placeholder="Digite os 10 números do INE"
      />
      {errors.ineEquipe && <span style={styles.error}>{errors.ineEquipe}</span>}

      <label style={styles.label}>
        8. Quantidade de pessoas vinculadas à Equipe de Saúde da Família
        (população cadastrada) *
      </label>
      <input
        style={styles.input}
        type="text"
        name="populacaoCadastrada"
        value={form.populacaoCadastrada}
        onChange={handleChange}
        placeholder="Ex: 3500"
      />
      {errors.populacaoCadastrada && (
        <span style={styles.error}>{errors.populacaoCadastrada}</span>
      )}

      <h3
        style={{
          color: "#00a79d",
          borderBottom: "1px solid #eee",
          paddingBottom: "10px",
          marginTop: "40px",
          marginBottom: "20px",
        }}
      >
        Infraestrutura para Médica (Ambiente Remoto)
      </h3>

      <label style={styles.label}>
        9. Onde serão realizados os atendimentos remotos pela médica gestante? *
      </label>
      <div style={styles.radioGroup}>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="localAtendimento"
            value="Na própria Unidade Básica de Saúde (UBS)"
            checked={
              form.localAtendimento ===
              "Na própria Unidade Básica de Saúde (UBS)"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Na própria Unidade Básica de Saúde (UBS)</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="localAtendimento"
            value="Em ambiente domiciliar (Home office)"
            checked={
              form.localAtendimento === "Em ambiente domiciliar (Home office)"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Em ambiente domiciliar (Home office)</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="localAtendimento"
            value="Em outro espaço físico disponibilizado pela Secretaria de Saúde"
            checked={
              form.localAtendimento ===
              "Em outro espaço físico disponibilizado pela Secretaria de Saúde"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>
            Em outro espaço físico disponibilizado pela Secretaria de Saúde
          </span>
        </label>
      </div>
      {errors.localAtendimento && (
        <span
          style={{ ...styles.error, marginTop: "-15px", marginBottom: "25px" }}
        >
          {errors.localAtendimento}
        </span>
      )}

      <label
        style={{ ...styles.label, marginTop: "20px", marginBottom: "15px" }}
      >
        10. Selecione as condições asseguradas para o local físico onde a médica
        executará o trabalho:
      </label>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {[
          {
            id: "compNotebook",
            titulo: "COMPUTADOR OU NOTEBOOK",
            desc: "Equipamento em perfeitas condições de uso, com processador que suporte os sistemas e navegador de internet.",
          },
          {
            id: "webcamMic",
            titulo: "WEBCAM E MICROFONE",
            desc: "Câmera e microfone integrados ou externos em pleno funcionamento para chamadas de vídeo.",
          },
          {
            id: "internetMedica",
            titulo: "CONEXÃO DE INTERNET",
            desc: "Acesso estável à internet com velocidade suficiente para transmissão de áudio e vídeo sem interrupções.",
          },
          {
            id: "ambientePrivativoMedica",
            titulo: "AMBIENTE PRIVATIVO",
            desc: "Local silencioso, com boa iluminação e que garanta o sigilo e a privacidade durante os atendimentos.",
          },
          {
            id: "mobiliarioErgonomico",
            titulo: "MOBILIÁRIO ERGONÔMICO",
            desc: "Cadeira e mesa adequadas que proporcionem conforto e ergonomia necessários para a médica gestante.",
          },
          {
            id: "acessoProntuario",
            titulo: "ACESSO AO PRONTUÁRIO (E-SUS PEC)",
            desc: "Instalação e garantia de acesso ao e-SUS PEC ou prontuário eletrônico utilizado pelo município.",
          },
          {
            id: "certificadoDigital",
            titulo: "CERTIFICADO DIGITAL / ASSINATURA",
            desc: "Certificado digital válido para assinatura eletrônica de prescrições, laudos e atestados.",
          },
          {
            id: "canalComunicacao",
            titulo: "TELEFONE OU CANAL DE COMUNICAÇÃO",
            desc: "Aparelho telefônico ou canal de comunicação ágil com a equipe de retaguarda da UBS.",
          },
        ].map((item) => (
          <label key={item.id} style={styles.checkboxContainer}>
            <input
              type="checkbox"
              name={item.id}
              checked={(form as any)[item.id]}
              onChange={handleChange}
              style={{ marginTop: "4px" }}
            />
            <span
              style={{ fontSize: "15px", lineHeight: "1.4", color: "#333" }}
            >
              <strong style={{ color: "#016185" }}>{item.titulo}:</strong>{" "}
              {item.desc}
            </span>
          </label>
        ))}
      </div>
    </div>,

    // ETAPA 1: Requisitos e Infraestrutura na Unidade de Saúde (UBS)
    <div key="etapa1">
      <h2
        style={{
          color: "#00a79d",
          borderBottom: "1px solid #eee",
          paddingBottom: "10px",
          marginBottom: "15px",
        }}
      >
        Requisitos e Infraestrutura na Unidade de Saúde (UBS)
      </h2>
      <p style={{ color: "#666", marginBottom: "20px", fontSize: "15px" }}>
        Por favor, selecione os requisitos técnicos e operacionais disponíveis
        na unidade:
      </p>
      <div style={{ display: "flex", flexDirection: "column" }}>
        {[
          {
            id: "estruturaApoio",
            titulo: "ESTRUTURA DE APOIO LOCAL",
            desc: "Rede de serviços de saúde disponível para dar suporte aos casos que necessitem de atendimento presencial ou encaminhamento.",
          },
          {
            id: "recursosMateriais",
            titulo: "RECURSOS MATERIAIS E INSUMOS MÉDICOS",
            desc: "Equipamentos suficientes para acolhimento e triagem de pacientes pela equipe de enfermagem, conforme previsto pela PNAB.",
          },
          {
            id: "espacoAdequado",
            titulo: "ESPAÇO ADEQUADO",
            desc: "Sala ou área na UBS que garanta privacidade e sigilo de informações durante as teleconsultas médicas, preferencialmente o consultório médico.",
          },
          {
            id: "equipamentosTecnologicos",
            titulo: "EQUIPAMENTOS TECNOLÓGICOS",
            desc: "01 computador com capacidade de transmissão de áudio e vídeo, 01 impressora, 01 telefone fixo e 01 aparelho móvel com conexão internet para chamadas de áudio e vídeo.",
          },
          {
            id: "conexaoInternet",
            titulo: "CONEXÃO DE INTERNET",
            desc: "Acesso a internet fixa ou via satélite com velocidade mínima de 30 Mbps e sem limite de dados.",
          },
          {
            id: "equipeRetaguarda",
            titulo: "EQUIPE DE RETAGUARDA",
            desc: "Existência de uma segunda eSF completa no município para apoio à equipe em atendimento médico remoto, caso necessário.",
          },
          {
            id: "responsavelTecnico",
            titulo: "RESPONSÁVEL TÉCNICO",
            desc: "Presença de um responsável técnico ou gerente de unidade, vinculado à eSF que receberá o projeto.",
          },
          {
            id: "eSusPecVersion",
            titulo: "E-SUS PEC APS",
            desc: "Utilização da versão 5.4.36 ou superior do e-SUS PEC APS.",
          },
          {
            id: "assinaturaDigital",
            titulo: "ACEITAÇÃO DE ASSINATURA DIGITAL",
            desc: "Por parte de outros setores e serviços vinculados á Secretaria Municipal de Saúde.",
          },
          {
            id: "fluxosDefinidos",
            titulo: "FLUXOS DEFINIDOS",
            desc: "Estabelecimento de fluxos claros de encaminhamento para casos que exigem cuidados além da teleconsulta.",
          },
          {
            id: "equipeMinima",
            titulo: "EQUIPE MÍNIMA",
            desc: "Equipe eSF com ausência somente do profissional médico. Composta por no mínimo: Enfermeiro, Técnico de Enfermagem e Agente(s) Comunitário(s) de Saúde.",
          },
        ].map((item) => (
          <label key={item.id} style={styles.checkboxContainer}>
            <input
              type="checkbox"
              name={item.id}
              checked={(form as any)[item.id]}
              onChange={handleChange}
              style={{ marginTop: "4px" }}
            />
            <span
              style={{ fontSize: "15px", lineHeight: "1.4", color: "#333" }}
            >
              <strong style={{ color: "#016185" }}>{item.titulo}:</strong>{" "}
              {item.desc}
            </span>
          </label>
        ))}
      </div>
      <div
        style={{
          backgroundColor: "#fff3cd",
          color: "#856404",
          border: "1px solid #ffeeba",
          padding: "16px",
          borderRadius: "10px",
          marginTop: "25px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <span style={{ fontSize: "22px", lineHeight: "1" }}>⚠️</span>
        <p
          style={{
            margin: 0,
            fontSize: "14px",
            fontWeight: "500",
            lineHeight: "1.4",
          }}
        >
          Todos os requisitos acima são necessários para garantir a qualidade e
          efetividade do serviço de telessaúde.
        </p>
      </div>
    </div>,
  ];

  return (
    <div style={styles.body}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.title}>
            Serviço de Apoio à Adaptação ao Trabalho Remoto da Médica Gestante
            na APS
          </h1>
          <p style={{ color: "#666", fontSize: "14px", marginTop: "0" }}>
            Formulário de Manifestação de Interesse na Estratégia de Adaptação
          </p>
        </div>
        <div
          className="no-print"
          style={{
            backgroundColor: "#f0f0f0",
            height: "6px",
            borderRadius: "3px",
            marginBottom: "30px",
          }}
        >
          <div
            style={{
              width: `${progresso}%`,
              backgroundColor: "#00a79d",
              height: "100%",
              borderRadius: "3px",
              transition: "0.3s",
            }}
          />
        </div>
        {secoes[etapaFormulario]}
        <div
          className="no-print"
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "30px",
          }}
        >
          {etapaFormulario > 0 && (
            <button style={styles.buttonSecondary} onClick={voltar}>
              Voltar
            </button>
          )}
          <button
            style={{ ...styles.buttonPrimary, marginLeft: "auto" }}
            onClick={
              etapaFormulario === TOTAL_ETAPAS - 1 ? handleSubmit : avancar
            }
            disabled={enviando}
          >
            {etapaFormulario === TOTAL_ETAPAS - 1
              ? enviando
                ? "Enviando..."
                : "Finalizar e Ver Relatório"
              : "Próxima"}
          </button>
        </div>
        <div style={styles.logoContainer}>
          <img src="/logo_agsus.png" alt="Logo AGSUS" style={styles.logoAgsus} />
          <img src="/logo_sus_ms.png" alt="Logo SUS Ministério da Saúde" style={styles.logoSus} />
        </div>
      </div>
    </div>
  );
}
