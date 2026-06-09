import { supabase } from "./supabaseClient";
import { useState, useEffect } from "react";

const TOTAL_ETAPAS = 4;

const handleBaixarPDF = () => {
  window.print();
};

const estadoInicialForm = {
  nomeCompleto: "",
  funcaoSecretaria: "",
  outraFuncao: "",
  email: "",
  uf: "",
  municipio: "",
  utilizaPecEsus: "",
  linkAcessoPec: "",
  manifestaInteresse: "",
  cpfGestor: "",
  telefoneGestor: "",
  nomeMedicaGestante: "",
  tipoVinculoMedica: "",
  dataInicioGestacao: "",
  dataPrevistaParto: "",
  cnesUbs: "",
  ineEquipe: "",
  populacaoCadastrada: "",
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
  localAtendimento: "",
  compNotebook: false,
  webcamMic: false,
  internetMedica: false,
  ambientePrivativoMedica: false,
  mobiliarioErgonomico: false,
  acessoProntuario: false,
  certificadoDigital: false,
  canalComunicacao: false,
};

export default function App() {
  const [etapaFormulario, setEtapaFormulario] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [progresso, setProgresso] = useState(0);

  // 2. Modifique o estado inicial para usar o nosso molde limpo
  const [form, setForm] = useState(estadoInicialForm);

  // 3. ADICIONE este novo estado logo abaixo para armazenar a lista de municípios dinâmica do IBGE
  const [listaMunicipios, setListaMunicipios] = useState<string[]>([]);
  const [carregandoMunicipios, setCarregandoMunicipios] = useState(false);

  // --- ATUALIZADO: Rótulos para exibição correta no relatório final ---
  const labelsChecklist: Record<string, string> = {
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

    // Novos itens da última aba mapeados das imagens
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
  };

  useEffect(() => {
    setProgresso(Math.round((etapaFormulario / (TOTAL_ETAPAS - 1)) * 100));
  }, [etapaFormulario]);

  useEffect(() => {
    if (form.dataInicioGestacao) {
      const dataInicio = new Date(form.dataInicioGestacao);
      dataInicio.setDate(dataInicio.getDate() + 240);
      setForm((prev) => ({
        ...prev,
        dataPrevistaParto: dataInicio.toISOString().split("T")[0],
      }));
    }
  }, [form.dataInicioGestacao]);

  // Busca municípios do IBGE em efeito cascata baseado na UF selecionada
  useEffect(() => {
    if (!form.uf) {
      setListaMunicipios([]);
      return;
    }

    const buscarMunicipios = async () => {
      setCarregandoMunicipios(true);
      try {
        const response = await fetch(
          `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${form.uf}/municipios?orderBy=nome`
        );
        const dados = await response.json();
        // Mapeia apenas o nome de cada município retornado pelo IBGE
        const nomes = dados.map((m: any) => m.nome);
        setListaMunicipios(nomes);
      } catch (error) {
        console.error("Erro ao buscar municípios do IBGE:", error);
      } finally {
        setCarregandoMunicipios(false);
      }
    };

    // Limpa o município selecionado anteriormente se o usuário mudar de UF
    setForm((prev) => ({ ...prev, municipio: "" }));
    buscarMunicipios();
  }, [form.uf]);

  const mascaraCPF = (v: any) =>
    v
      .replace(/\D/g, "")
      .substring(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");

  const mascaraTelefone = (v: any) =>
    v
      .replace(/\D/g, "")
      .substring(0, 11)
      .replace(/^(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{5})(\d)/, "$1-$2");

  function validarEtapa() {
    const novosErros: Record<string, string> = {};
    if (etapaFormulario === 0) {
      if (!form.nomeCompleto.trim()) novosErros.nomeCompleto = "Obrigatório";
      if (!form.uf) novosErros.uf = "Obrigatório";
      if (!form.municipio.trim()) novosErros.municipio = "Obrigatório";

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!form.email.trim()) {
        novosErros.email = "Obrigatório";
      } else if (!emailRegex.test(form.email)) {
        novosErros.email = "Insira um e-mail válido (ex: nome@dominio.com)";
      }

      if (!form.funcaoSecretaria) {
        novosErros.funcaoSecretaria = "Selecione uma opção";
      } else if (
        form.funcaoSecretaria === "Outro" &&
        !form.outraFuncao.trim()
      ) {
        novosErros.outraFuncao = "Especifique a sua função";
      }

      if (!form.utilizaPecEsus) {
        novosErros.utilizaPecEsus = "Selecione uma opção";
      } else if (form.utilizaPecEsus === "Sim" && !form.linkAcessoPec.trim()) {
        novosErros.linkAcessoPec = "Insira o link de acesso";
      }

      if (!form.manifestaInteresse)
        novosErros.manifestaInteresse = "Selecione uma opção";
    } else if (etapaFormulario === 1) {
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
    } else if (etapaFormulario === 3) {
      // Validação obrigatória da localidade na última aba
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
    else if (name === "cpfGestor")
      setForm({ ...form, [name]: mascaraCPF(value) });
    else if (name === "telefoneGestor")
      setForm({ ...form, [name]: mascaraTelefone(value) });
    else if (name === "cnesUbs") {
      const apenasNumeros = value.replace(/\D/g, "").substring(0, 7);
      setForm({ ...form, [name]: apenasNumeros });
    } else if (name === "ineEquipe") {
      const apenasNumeros = value.replace(/\D/g, "").substring(0, 10);
      setForm({ ...form, [name]: apenasNumeros });
    } else if (name === "populacaoCadastrada") {
      const apenasNumeros = value.replace(/\D/g, "");
      setForm({ ...form, [name]: apenasNumeros });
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

    // Mapeamento completo e fiel de TODOS os campos coletados no estado form
    const dadosParaSalvar = {
      // Etapa 1
      nomeCompleto: form.nomeCompleto,
      funcaoSecretaria: form.funcaoSecretaria,
      outraFuncao: form.funcaoSecretaria === "Outro" ? form.outraFuncao : null,
      email: form.email,
      uf: form.uf,
      municipio: form.municipio,
      utilizaPecEsus: form.utilizaPecEsus,
      linkAcessoPec: form.utilizaPecEsus === "Sim" ? form.linkAcessoPec : null,
      manifestaInteresse: form.manifestaInteresse,
      cpfGestor: form.cpfGestor,
      telefoneGestor: form.telefoneGestor,

      // Etapa 2
      nomeMedicaGestante: form.nomeMedicaGestante,
      tipoVinculoMedica: form.tipoVinculoMedica,
      dataInicioGestacao: form.dataInicioGestacao,
      dataPrevistaParto: form.dataPrevistaParto,
      cnesUbs: form.cnesUbs,
      ineEquipe: form.ineEquipe,
      populacaoCadastrada: form.populacaoCadastrada,

      // Etapa 3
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

      // Etapa 4
      localAtendimento: form.localAtendimento,
      compNotebook: form.compNotebook,
      webcamMic: form.webcamMic,
      internetMedica: form.internetMedica,
      ambientePrivativoMedica: form.ambientePrivativoMedica,
      mobiliarioErgonomico: form.mobiliarioErgonomico,
      acessoProntuario: form.acessoProntuario,
      certificadoDigital: form.certificadoDigital,
      canalComunicacao: form.canalComunicacao
    };

    // Enviando o payload completo para a tabela do Supabase
    const { error } = await supabase
      .from("adesoes_medicas")
      .insert([dadosParaSalvar]);

    setEnviando(false);

    if (error) {
      alert("Erro ao salvar os dados: " + error.message);
    } else {
      setEnviado(true);
    }
  };

  const styles = {
    body: {
      backgroundColor: "#e3ede4",
      minHeight: "100vh",
      padding: "40px 20px",
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    },
    card: {
      backgroundColor: "#ffffff",
      maxWidth: "850px",
      margin: "0 auto",
      borderRadius: "25px",
      padding: "40px",
      boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
    },
    header: { textAlign: "center" as const, marginBottom: "30px" },
    title: { color: "#4a7c59", fontSize: "24px", marginBottom: "10px" },
    label: {
      display: "block",
      fontWeight: "600",
      marginBottom: "10px",
      color: "#333",
      fontSize: "16px",
    },
    input: {
      width: "100%",
      padding: "12px",
      borderRadius: "10px",
      border: "1px solid #ccc",
      marginBottom: "20px",
      boxSizing: "border-box" as const,
      fontSize: "16px",
    },
    error: {
      color: "#d93025",
      fontSize: "14px",
      marginTop: "-15px",
      display: "block",
      marginBottom: "15px",
    },
    buttonPrimary: {
      backgroundColor: "#4a7c59",
      color: "white",
      padding: "12px 30px",
      border: "none",
      borderRadius: "10px",
      cursor: "pointer",
      fontSize: "16px",
      fontWeight: "bold",
    },
    buttonSecondary: {
      backgroundColor: "transparent",
      color: "#666",
      padding: "12px 30px",
      border: "1px solid #ccc",
      borderRadius: "10px",
      cursor: "pointer",
      fontSize: "16px",
    },
    checkboxContainer: {
      display: "flex",
      gap: "12px",
      alignItems: "flex-start",
      padding: "12px",
      borderRadius: "8px",
      border: "1px solid #eee",
      marginBottom: "10px",
      cursor: "pointer",
    },
    radioGroup: {
      display: "flex",
      flexDirection: "column" as const,
      gap: "14px",
      marginTop: "10px",
      marginBottom: "25px",
    },
    radioLabel: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      cursor: "pointer",
      fontSize: "15px",
      color: "#333",
    },
    radioRowGroup: {
      display: "flex",
      gap: "25px",
      marginTop: "5px",
      marginBottom: "25px",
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
        <div style={styles.card}>
          <div style={{ textAlign: "center", marginBottom: "30px" }}>
            <span style={{ fontSize: "50px" }}>📋</span>
            <h1 style={{ ...styles.title, color: "#2e5a3c", fontSize: "28px" }}>
              Relatório de Adesão à Estratégia
            </h1>
            <p style={{ color: "#666" }}>
              Adesão processada com sucesso. Abaixo constam os dados registrados
              e o diagnóstico de infraestrutura estrutural.
            </p>
          </div>

          <div
            style={{
              background: "#f9f9f9",
              padding: "20px",
              borderRadius: "15px",
              marginBottom: "30px",
              border: "1px solid #eee",
            }}
          >
            <h3
              style={{ color: "#4a7c59", marginTop: 0, marginBottom: "15px" }}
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
              <div>
                <strong>Nome Completo:</strong> {form.nomeCompleto}
              </div>
              <div>
                <strong>E-mail:</strong> {form.email}
              </div>
              <div>
                <strong>Município/UF:</strong> {form.municipio} -{" "}
                {form.uf.toUpperCase()}
              </div>
              <div>
                <strong>Função do Respondente:</strong>{" "}
                {form.funcaoSecretaria === "Outro"
                  ? form.outraFuncao
                  : form.funcaoSecretaria}
              </div>
              <div>
                <strong>Utiliza PEC E-SUS APS?</strong> {form.utilizaPecEsus}{" "}
                {form.utilizaPecEsus === "Sim" && `(${form.linkAcessoPec})`}
              </div>
              <div>
                <strong>Manifesta Interesse no Apoio?</strong>{" "}
                {form.manifestaInteresse}
              </div>

              <div
                style={{
                  gridColumn: "1 / span 2",
                  borderTop: "1px dashed #ccc",
                  paddingTop: "10px",
                  marginTop: "5px",
                }}
              >
                <strong>Médica Gestante:</strong> {form.nomeMedicaGestante}
              </div>
              <div>
                <strong>Tipo de Vínculo:</strong> {form.tipoVinculoMedica}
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

          <div style={{ marginBottom: "25px" }}>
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
              <ul
                style={{
                  paddingLeft: "20px",
                  color: "#333",
                  lineHeight: "1.6",
                }}
              >
                {marcados.map((key) => (
                  <li key={key} style={{ marginBottom: "6px" }}>
                    {labelsChecklist[key]}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div style={{ marginBottom: "35px" }}>
            <h3
              style={{
                color: "#c62828",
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
              <ul
                style={{
                  paddingLeft: "20px",
                  color: "#c62828",
                  lineHeight: "1.6",
                }}
              >
                {pendentes.map((key) => (
                  <li key={key} style={{ marginBottom: "6px", color: "#555" }}>
                    <span style={{ color: "#c62828", fontWeight: "bold" }}>
                      [Pendente]
                    </span>{" "}
                    {labelsChecklist[key]}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: "15px", flexWrap: "wrap" }}>
            <button
              onClick={() => {
                setForm(estadoInicialForm); // 👈 ISSO AQUI apaga todos os dados antigos!
                setErrors({});              // Limpa mensagens de erro antigas
                setEnviado(false);          // Sai da tela de relatório
                setEtapaFormulario(0);      // Volta para a etapa inicial
              }}
              style={styles.buttonPrimary}
            >
              Nova Adesão
            </button>

            <button 
              onClick={handleBaixarPDF} 
              style={{
                backgroundColor: '#1a365d',
                color: '#ffffff',
                padding: '12px 30px',
                border: 'none',
                borderRadius: '10px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              💾 Baixar Extrato em PDF
            </button>
          </div>
        </div>
      </div>
    );
  }

  const secoes = [
    // ETAPA 0: Identificação e Adesão do Município
    <div key="etapa0">
      <h2
        style={{
          color: "#4a7c59",
          borderBottom: "1px solid #eee",
          paddingBottom: "10px",
          marginBottom: "20px",
        }}
      >
        Identificação e Adesão do Município
      </h2>

      <label style={styles.label}>1. Nome Completo *</label>
      <input
        style={styles.input}
        type="text"
        name="nomeCompleto"
        value={form.nomeCompleto}
        onChange={handleChange}
        placeholder="Digite seu nome completo"
      />
      {errors.nomeCompleto && (
        <span style={styles.error}>{errors.nomeCompleto}</span>
      )}

      <label style={{ ...styles.label, marginBottom: "5px" }}>
        2. Função na secretaria municipal/distrital de saúde: *
      </label>
      <div style={styles.radioGroup}>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="funcaoSecretaria"
            value="Secretário(a) municipal/distrital de Saúde"
            checked={
              form.funcaoSecretaria ===
              "Secretário(a) municipal/distrital de Saúde"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Secretário(a) municipal/distrital de Saúde</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="funcaoSecretaria"
            value="Diretor(a) ou Coordenador(a) da Atenção Primária à Saúde"
            checked={
              form.funcaoSecretaria ===
              "Diretor(a) ou Coordenador(a) da Atenção Primária à Saúde"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Diretor(a) ou Coordenador(a) da Atenção Primária à Saúde</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="funcaoSecretaria"
            value="Outro"
            checked={form.funcaoSecretaria === "Outro"}
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Outro:</span>
        </label>
      </div>

      {form.funcaoSecretaria === "Outro" && (
        <div
          style={{
            marginTop: "-15px",
            marginBottom: "25px",
            paddingLeft: "28px",
          }}
        >
          <input
            type="text"
            name="outraFuncao"
            value={form.outraFuncao}
            onChange={handleChange}
            placeholder="Especifique sua função..."
            style={{
              width: "100%",
              border: "none",
              borderBottom: "1px solid #aaa",
              borderRadius: "0px",
              padding: "6px 0px",
              fontSize: "16px",
              outline: "none",
              backgroundColor: "transparent",
            }}
          />
          {errors.outraFuncao && (
            <span
              style={{
                color: "#d93025",
                fontSize: "14px",
                display: "block",
                marginTop: "5px",
              }}
            >
              {errors.outraFuncao}
            </span>
          )}
        </div>
      )}
      {errors.funcaoSecretaria && (
        <span
          style={{ ...styles.error, marginTop: "-15px", marginBottom: "25px" }}
        >
          {errors.funcaoSecretaria}
        </span>
      )}

      <label style={styles.label}>3. E-mail *</label>
      <input
        style={styles.input}
        type="email"
        name="email"
        value={form.email}
        onChange={handleChange}
        placeholder="exemplo@municipio.gov.br"
      />
      {errors.email && <span style={styles.error}>{errors.email}</span>}

      <label style={styles.label}>4. Estado (UF) *</label>
      <select
        style={styles.input}
        name="uf"
        value={form.uf}
        onChange={handleChange}
      >
        <option value="">Selecione o Estado</option>
        {[
          "AC",
          "AL",
          "AP",
          "AM",
          "BA",
          "CE",
          "DF",
          "ES",
          "GO",
          "MA",
          "MT",
          "MS",
          "MG",
          "PA",
          "PB",
          "PR",
          "PE",
          "PI",
          "RJ",
          "RN",
          "RS",
          "RO",
          "RR",
          "SC",
          "SP",
          "SE",
          "TO",
        ].map((uf) => (
          <option key={uf} value={uf}>
            {uf}
          </option>
        ))}
      </select>
      {errors.uf && <span style={styles.error}>{errors.uf}</span>}

      <label style={styles.label}>5. Qual o Município? *</label>
      <select
        style={styles.input}
        name="municipio"
        value={form.municipio}
        onChange={handleChange}
        disabled={!form.uf || carregandoMunicipios}
      >
        <option value="">
          {!form.uf 
            ? "Selecione primeiro o Estado (UF)" 
            : carregandoMunicipios 
              ? "Carregando municípios..." 
              : "Selecione o Município"
          }
        </option>
        {listaMunicipios.map((mun) => (
          <option key={mun} value={mun}>
            {mun}
          </option>
        ))}
      </select>
      {errors.municipio && <span style={styles.error}>{errors.municipio}</span>}

      <label style={{ ...styles.label, marginBottom: "5px" }}>
        6. Utiliza <em>PEC</em> E-SUS APS? *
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
            style={{ ...styles.label, fontSize: "14px", fontWeight: "normal" }}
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
            <span style={{ ...styles.error, marginTop: "-15px" }}>
              {errors.linkAcessoPec}
            </span>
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

      <label style={{ ...styles.label, marginBottom: "5px" }}>
        7. Você manifesta interesse em aderir ao Apoio à Adaptação ao Trabalho
        Remoto da médica gestante na APS? *
      </label>
      <div style={styles.radioRowGroup}>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="manifestaInteresse"
            value="Sim"
            checked={form.manifestaInteresse === "Sim"}
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Sim</span>
        </label>
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="manifestaInteresse"
            value="Não"
            checked={form.manifestaInteresse === "Não"}
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Não</span>
        </label>
      </div>
      {errors.manifestaInteresse && (
        <span
          style={{ ...styles.error, marginTop: "-15px", marginBottom: "25px" }}
        >
          {errors.manifestaInteresse}
        </span>
      )}
    </div>,

    // ETAPA 1: Dados da Médica Gestante e Vinculação
    <div key="etapa1">
      <h2
        style={{
          color: "#4a7c59",
          borderBottom: "1px solid #eee",
          paddingBottom: "10px",
          marginBottom: "20px",
        }}
      >
        Dados da Médica Gestante e Vinculação
      </h2>

      <label style={styles.label}>1. Nome completo da médica Gestante *</label>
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
        2. Tipo de vínculo *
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
        <label style={styles.radioLabel}>
          <input
            type="radio"
            name="tipoVinculoMedica"
            value="Programa de Provimento - Médicos pelo Brasil"
            checked={
              form.tipoVinculoMedica ===
              "Programa de Provimento - Médicos pelo Brasil"
            }
            onChange={handleChange}
            style={{ width: "18px", height: "18px" }}
          />
          <span>Programa de Provimento - Médicos pelo Brasil</span>
        </label>
      </div>
      {errors.tipoVinculoMedica && (
        <span
          style={{ ...styles.error, marginTop: "-15px", marginBottom: "25px" }}
        >
          {errors.tipoVinculoMedica}
        </span>
      )}

      <label style={styles.label}>3. Data do início da gestação *</label>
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
        4. Data de Previsão de Encerramento da Gestação (Cálculo Automático)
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
        5. Cadastro Nacional de Estabelecimento de Saúde (CNES) *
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
        6. Identificador Nacional de Equipe (INE) *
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
        7. Quantidade de pessoas vinculadas à Equipe de Saúde da Família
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
    </div>,

    // ETAPA 2: Infraestrutura da Unidade (Telessaúde)
    <div key="etapa2">
      <h2
        style={{
          color: "#4a7c59",
          borderBottom: "1px solid #eee",
          paddingBottom: "10px",
          marginBottom: "15px",
        }}
      >
        Requisitos e Infraestrutura para Telessaúde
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
            desc: "Utilização da versão 5.3.17 ou superior do e-SUS PEC APS.",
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
              <strong style={{ color: "#2e5a3c" }}>{item.titulo}:</strong>{" "}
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
          boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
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

    // --- MODIFICADO: ETAPA 3 (ÚLTIMA ABA): Localidade e Requisitos da Médica ---
    <div key="etapa3">
      <h2
        style={{
          color: "#4a7c59",
          borderBottom: "1px solid #eee",
          paddingBottom: "10px",
          marginBottom: "15px",
        }}
      >
        Infraestrutura para Médica (Ambiente Remoto)
      </h2>

      {/* 📍 Seção 1: Pergunta sobre Localidade */}
      <label style={styles.label}>
        1. Onde serão realizados os atendimentos remotos pela médica gestante? *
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

      {/* 📋 Seção 2: Checklist baseado nas imagens */}
      <label
        style={{ ...styles.label, marginTop: "20px", marginBottom: "15px" }}
      >
        2. Selecione as condições asseguradas para o local físico onde a médica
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
              <strong style={{ color: "#2e5a3c" }}>{item.titulo}:</strong>{" "}
              {item.desc}
            </span>
          </label>
        ))}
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
              backgroundColor: "#4a7c59",
              height: "100%",
              borderRadius: "3px",
              transition: "0.3s",
            }}
          />
        </div>

        {secoes[etapaFormulario]}

        <div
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
          >
            {etapaFormulario === TOTAL_ETAPAS - 1
              ? enviando
                ? "Enviando..."
                : "Finalizar e Ver Relatório"
              : "Próxima"}
          </button>
        </div>
      </div>
    </div>
  );
}