/* =========================================================================
   MASSAVILLE · CONFIGURAÇÃO DO SITE
   Edite só este arquivo para trocar contatos, índices da calculadora e
   os momentos em que os textos aparecem sobre o vídeo.
   ========================================================================= */
window.MASSAVILLE_CONFIG = {

  /* ---------------- CONTATO ----------------
     Números tirados do site atual (massaville.com.br).
     whatsapp: só números, com 55 + DDD. Ex.: "5547999999999"        */
  whatsapp: "5547988100665",
  whatsappExibicao: "(47) 98810-0665",
  telefone: "554734541414",
  telefoneExibicao: "(47) 3454-1414",

  endereco: {
    rua: "Rua Etel, 178",
    bairro: "Itinga",
    cidade: "Araquari",
    uf: "SC",
    cep: "89245-000"
  },

  /* Pino da fábrica no mapa. Hoje marca a Rua Etel (posição da rua no OpenStreetMap, não do nº 178).
     Para acertar: no Google Maps, clique com o botão direito na fábrica e copie os dois números. */
  fabrica: { lat: -26.41240, lng: -48.79614 },

  /* Mensagem padrão do botão flutuante e do "Solicitar orçamento" */
  mensagemPadrao: "Olá, Massaville! Vim pelo site e gostaria de um orçamento.",

  /* ---------------- CALCULADORA DE MATERIAL ----------------
     !!! CONFIRMAR COM A MASSAVILLE !!!
     Os números abaixo são VALORES DE EXEMPLO só para a prévia funcionar.
     Não são índices oficiais da empresa. Substitua pelos índices reais.

     Reboco:        m³ = área (m²) × espessura (cm) / 100 × (1 + perda)
     Assentamento:  m³ = área (m²) × consumoPorM2PorCm × junta (cm) × (1 + perda)
  */
  calculadora: {
    reboco: {
      nome: "Reboco",
      rotuloEspessura: "Espessura do reboco (cm)",
      espessuraPadraoCm: 2,        // CONFIRMAR COM A MASSAVILLE
      espessuraMinCm: 0.5,
      espessuraMaxCm: 6,
      perda: 0.10                  // CONFIRMAR COM A MASSAVILLE (10% = exemplo)
    },
    assentamento: {
      nome: "Assentamento de alvenaria",
      rotuloEspessura: "Espessura da junta (cm)",
      espessuraPadraoCm: 1,        // CONFIRMAR COM A MASSAVILLE
      espessuraMinCm: 0.5,
      espessuraMaxCm: 3,
      consumoPorM2PorCm: 0.012,    // m³ de argamassa por m² de parede, por cm de junta. CONFIRMAR COM A MASSAVILLE
      perda: 0.10                  // CONFIRMAR COM A MASSAVILLE (10% = exemplo)
    },
    casasDecimais: 2
  },

  /* ---------------- ANIMAÇÃO DO TOPO ----------------
     Os textos de cada fase ficam no index.html (seção "FILME").
     Altura da seção animada, em telas. 0 = padrão (6 no computador, 5,2 no celular).
     Maior = animação mais lenta. */
  alturaAnimacaoTelas: 0
};
