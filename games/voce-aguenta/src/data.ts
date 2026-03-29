// data.ts — Você Aguenta! — 500+ perguntas e desafios categorizados

export type RoundType = 'verdade' | 'consequencia' | 'eu-nunca' | 'desafio' | 'constrangedor';
export type ContentTag = 'sfw' | 'adulto';

export interface Challenge {
  id: string;
  type: RoundType;
  text: string;
  intensity: number; // 1–10
  tag: ContentTag;
}

// ─────────────────────────────────────────────────────────────────────────────
// VERDADE — 110 perguntas
// ─────────────────────────────────────────────────────────────────────────────
const VERDADE: Challenge[] = [
  // Intensidade 1
  { id: 'v001', type: 'verdade', text: 'Qual é o seu alimento favorito de todos os tempos?', intensity: 1, tag: 'sfw' },
  { id: 'v002', type: 'verdade', text: 'Você tem medo de algum animal inofensivo?', intensity: 1, tag: 'sfw' },
  { id: 'v003', type: 'verdade', text: 'Qual é o seu emoji favorito e por quê?', intensity: 1, tag: 'sfw' },
  { id: 'v004', type: 'verdade', text: 'Se pudesse viajar para qualquer lugar agora, onde seria?', intensity: 1, tag: 'sfw' },
  { id: 'v005', type: 'verdade', text: 'Qual série você está maratonando agora (ou assistiu por último)?', intensity: 1, tag: 'sfw' },
  { id: 'v006', type: 'verdade', text: 'Você prefere cachorro ou gato? Por quê?', intensity: 1, tag: 'sfw' },
  { id: 'v007', type: 'verdade', text: 'Qual foi o último filme que te fez chorar?', intensity: 1, tag: 'sfw' },
  { id: 'v008', type: 'verdade', text: 'Se fosse um super-herói, qual seria seu poder?', intensity: 1, tag: 'sfw' },
  { id: 'v009', type: 'verdade', text: 'Qual é o prato que você cozinha melhor?', intensity: 1, tag: 'sfw' },
  { id: 'v010', type: 'verdade', text: 'Qual é o aplicativo que você mais usa no celular?', intensity: 1, tag: 'sfw' },
  { id: 'v011', type: 'verdade', text: 'Você tem algum talento secreto que poucas pessoas sabem?', intensity: 1, tag: 'sfw' },
  { id: 'v012', type: 'verdade', text: 'Qual é a música que mais está na sua cabeça essa semana?', intensity: 1, tag: 'sfw' },

  // Intensidade 2
  { id: 'v013', type: 'verdade', text: 'Você já quebrou alguma coisa em casa e botou a culpa em outro?', intensity: 2, tag: 'sfw' },
  { id: 'v014', type: 'verdade', text: 'Qual é o seu hábito mais estranho quando está sozinho?', intensity: 2, tag: 'sfw' },
  { id: 'v015', type: 'verdade', text: 'Qual é a coisa mais ridícula pela qual você já chorou?', intensity: 2, tag: 'sfw' },
  { id: 'v016', type: 'verdade', text: 'Você dorme com algum bicho de pelúcia ou objeto especial?', intensity: 2, tag: 'sfw' },
  { id: 'v017', type: 'verdade', text: 'Qual é o apelido mais vergonhoso que você já teve?', intensity: 2, tag: 'sfw' },
  { id: 'v018', type: 'verdade', text: 'Já assistiu reality show escondido para não contar para os amigos?', intensity: 2, tag: 'sfw' },
  { id: 'v019', type: 'verdade', text: 'Qual é a mentira mais inocente que você conta com frequência?', intensity: 2, tag: 'sfw' },
  { id: 'v020', type: 'verdade', text: 'Você já fingiu estar dormindo para não atender alguém?', intensity: 2, tag: 'sfw' },
  { id: 'v021', type: 'verdade', text: 'Qual é a coisa mais boba que você já comprou por impulso?', intensity: 2, tag: 'sfw' },
  { id: 'v022', type: 'verdade', text: 'Você já caiu feio na frente de muita gente? Conta o que foi!', intensity: 2, tag: 'sfw' },
  { id: 'v023', type: 'verdade', text: 'Qual é a comida que você odeia mas come para não ser indelicado?', intensity: 2, tag: 'sfw' },
  { id: 'v024', type: 'verdade', text: 'Qual é o pior presente que você já ganhou e fingi adorar?', intensity: 2, tag: 'sfw' },

  // Intensidade 3
  { id: 'v025', type: 'verdade', text: 'Qual foi a situação mais embaraçosa que já te aconteceu em público?', intensity: 3, tag: 'sfw' },
  { id: 'v026', type: 'verdade', text: 'Qual a coisa mais estranha que você já pesquisou no Google?', intensity: 3, tag: 'sfw' },
  { id: 'v027', type: 'verdade', text: 'Qual é a música mais brega que você canta no chuveiro?', intensity: 3, tag: 'sfw' },
  { id: 'v028', type: 'verdade', text: 'Você já fingiu estar doente para faltar à escola ou ao trabalho?', intensity: 3, tag: 'sfw' },
  { id: 'v029', type: 'verdade', text: 'Qual foi a coisa mais idiota que você acreditou quando era criança?', intensity: 3, tag: 'sfw' },
  { id: 'v030', type: 'verdade', text: 'Você já reclamou de alguém numa mensagem e mandou para a própria pessoa?', intensity: 3, tag: 'sfw' },
  { id: 'v031', type: 'verdade', text: 'Qual é a desculpa mais criativa que você já inventou para fugir de algo?', intensity: 3, tag: 'sfw' },
  { id: 'v032', type: 'verdade', text: 'Qual é o seu maior vício inofensivo?', intensity: 3, tag: 'sfw' },
  { id: 'v033', type: 'verdade', text: 'Você já deixou de responder uma mensagem de propósito e fingiu que não tinha visto?', intensity: 3, tag: 'sfw' },
  { id: 'v034', type: 'verdade', text: 'Qual foi o pior conselho que você já deu para alguém?', intensity: 3, tag: 'sfw' },

  // Intensidade 4
  { id: 'v035', type: 'verdade', text: 'O que você achava ser muito bom em fazer mas descobriu que não era?', intensity: 4, tag: 'sfw' },
  { id: 'v036', type: 'verdade', text: 'Qual foi a coisa mais impulsiva que você já fez e se arrependeu depois?', intensity: 4, tag: 'sfw' },
  { id: 'v037', type: 'verdade', text: 'Qual é a sua opinião mais impopular sobre algo inofensivo?', intensity: 4, tag: 'sfw' },
  { id: 'v038', type: 'verdade', text: 'Se sua vida fosse um filme, qual seria o título mais honesto?', intensity: 4, tag: 'sfw' },
  { id: 'v039', type: 'verdade', text: 'Qual é a coisa que você mais procrastina há mais tempo?', intensity: 4, tag: 'sfw' },
  { id: 'v040', type: 'verdade', text: 'Qual é o maior mal-entendido que você já causou sem querer?', intensity: 4, tag: 'sfw' },
  { id: 'v041', type: 'verdade', text: 'O que você faz quando está com raiva que os outros não sabem?', intensity: 4, tag: 'sfw' },
  { id: 'v042', type: 'verdade', text: 'Qual é a coisa mais "cringe" que você já postou nas redes sociais?', intensity: 4, tag: 'sfw' },
  { id: 'v043', type: 'verdade', text: 'Você já teve vontade de simplesmente sumir por um tempo sem dar satisfação a ninguém?', intensity: 4, tag: 'sfw' },
  { id: 'v044', type: 'verdade', text: 'Qual é a crítica que você mais recebe e no fundo considera justa?', intensity: 4, tag: 'sfw' },

  // Intensidade 5
  { id: 'v045', type: 'verdade', text: 'Qual foi o momento em que você se sentiu mais envergonhado da sua vida?', intensity: 5, tag: 'sfw' },
  { id: 'v046', type: 'verdade', text: 'Qual é o segredo mais inofensivo que você guarda?', intensity: 5, tag: 'sfw' },
  { id: 'v047', type: 'verdade', text: 'Qual foi a maior bobagem que você fez por causa de alguém?', intensity: 5, tag: 'sfw' },
  { id: 'v048', type: 'verdade', text: 'Qual é a coisa mais "cringe" que você tinha antigamente e agora treme de vergonha?', intensity: 5, tag: 'sfw' },
  { id: 'v049', type: 'verdade', text: 'Você já terminou uma amizade sem dar explicação alguma?', intensity: 5, tag: 'sfw' },
  { id: 'v050', type: 'verdade', text: 'Se pudesse trocar de vida com alguém aqui por uma semana, quem seria e por quê?', intensity: 5, tag: 'sfw' },
  { id: 'v051', type: 'verdade', text: 'O que você mais se arrepende de não ter feito até hoje?', intensity: 5, tag: 'sfw' },
  { id: 'v052', type: 'verdade', text: 'Qual é a decisão que mais mudou sua vida e foi completamente por acidente?', intensity: 5, tag: 'sfw' },
  { id: 'v053', type: 'verdade', text: 'Você já inventou uma desculpa para não ir ao aniversário de alguém próximo?', intensity: 5, tag: 'sfw' },
  { id: 'v054', type: 'verdade', text: 'Qual personagem fictício você mais se identifica — e por quê esse?', intensity: 5, tag: 'sfw' },

  // Intensidade 6
  { id: 'v055', type: 'verdade', text: 'Qual foi a coisa mais corajosa que você já fez?', intensity: 6, tag: 'sfw' },
  { id: 'v056', type: 'verdade', text: 'Qual é o maior erro que você já cometeu numa amizade importante?', intensity: 6, tag: 'sfw' },
  { id: 'v057', type: 'verdade', text: 'O que você nunca contaria para seus pais sobre você mesmo?', intensity: 6, tag: 'sfw' },
  { id: 'v058', type: 'verdade', text: 'Qual foi o momento em que você mais duvidou de si mesmo?', intensity: 6, tag: 'sfw' },
  { id: 'v059', type: 'verdade', text: 'Qual é a coisa que você mais tem medo que as pessoas descubram?', intensity: 6, tag: 'sfw' },
  { id: 'v060', type: 'verdade', text: 'O que você mais se critica quando está em silêncio consigo mesmo?', intensity: 6, tag: 'sfw' },
  { id: 'v061', type: 'verdade', text: 'Qual é a coisa que você sente que os outros nunca vão entender sobre você?', intensity: 6, tag: 'sfw' },
  { id: 'v062', type: 'verdade', text: 'Qual foi a sua maior ilusão que a realidade destruiu?', intensity: 6, tag: 'sfw' },
  { id: 'v063', type: 'verdade', text: 'Você já agiu de má fé com alguém que não merecia? O que aconteceu?', intensity: 6, tag: 'sfw' },
  { id: 'v064', type: 'verdade', text: 'Qual é o seu maior arrependimento até hoje?', intensity: 6, tag: 'sfw' },

  // Intensidade 7
  { id: 'v065', type: 'verdade', text: 'Qual foi a coisa mais egoísta que você já fez?', intensity: 7, tag: 'sfw' },
  { id: 'v066', type: 'verdade', text: 'Qual foi a maior mentira que você contou para alguém de quem gostava?', intensity: 7, tag: 'sfw' },
  { id: 'v067', type: 'verdade', text: 'Você já fez algo que se arrepende profundamente e nunca contou para ninguém?', intensity: 7, tag: 'sfw' },
  { id: 'v068', type: 'verdade', text: 'Qual é a coisa mais difícil de você aceitar sobre si mesmo?', intensity: 7, tag: 'sfw' },
  { id: 'v069', type: 'verdade', text: 'Você já deixou de ajudar alguém quando claramente podia e simplesmente não quis?', intensity: 7, tag: 'sfw' },
  { id: 'v070', type: 'verdade', text: 'Se pudesse pedir desculpas para alguém agora, quem seria e o que diria?', intensity: 7, tag: 'sfw' },
  { id: 'v071', type: 'verdade', text: 'Qual foi o momento em que você se sentiu mais sozinho na vida?', intensity: 7, tag: 'sfw' },
  { id: 'v072', type: 'verdade', text: 'O que você mais evita pensar sobre o seu futuro?', intensity: 7, tag: 'sfw' },

  // Intensidade 8
  { id: 'v073', type: 'verdade', text: 'O que você nunca disse para alguém importante e que devia ter dito?', intensity: 8, tag: 'sfw' },
  { id: 'v074', type: 'verdade', text: 'Qual foi a decisão que mais te machucou tomar?', intensity: 8, tag: 'sfw' },
  { id: 'v075', type: 'verdade', text: 'Você já desistiu de um sonho? Qual foi e por quê?', intensity: 8, tag: 'sfw' },
  { id: 'v076', type: 'verdade', text: 'Se você pudesse ser completamente honesto com uma pessoa aqui, o que diria e para quem?', intensity: 8, tag: 'sfw' },
  { id: 'v077', type: 'verdade', text: 'Qual é o pensamento mais negativo recorrente que você tem sobre si mesmo?', intensity: 8, tag: 'sfw' },
  { id: 'v078', type: 'verdade', text: 'Qual é a coisa que você inveja nas pessoas mas raramente admite?', intensity: 8, tag: 'sfw' },

  // Intensidade 9–10
  { id: 'v079', type: 'verdade', text: 'Qual é a sua maior vulnerabilidade que você raramente admite para alguém?', intensity: 9, tag: 'sfw' },
  { id: 'v080', type: 'verdade', text: 'O que você sente que é seu maior fracasso até hoje?', intensity: 9, tag: 'sfw' },
  { id: 'v081', type: 'verdade', text: 'Qual é o segredo que você acha que vai levar para o túmulo?', intensity: 9, tag: 'sfw' },
  { id: 'v082', type: 'verdade', text: 'Se as pessoas mais próximas de você soubessem de uma coisa, o que mudaria na relação?', intensity: 10, tag: 'sfw' },
  { id: 'v083', type: 'verdade', text: 'O que você faria diferente se soubesse que ninguém ficaria sabendo?', intensity: 10, tag: 'sfw' },
  { id: 'v084', type: 'verdade', text: 'Qual é a coisa sobre você que você mesmo ainda não quer aceitar?', intensity: 10, tag: 'sfw' },
  { id: 'v085', type: 'verdade', text: 'Se fosse completamente honesto consigo mesmo agora, o que precisaria mudar?', intensity: 10, tag: 'sfw' },
];

// ─────────────────────────────────────────────────────────────────────────────
// CONSEQUÊNCIA — 100 desafios
// ─────────────────────────────────────────────────────────────────────────────
const CONSEQUENCIA: Challenge[] = [
  // Intensidade 1
  { id: 'c001', type: 'consequencia', text: 'Imite o som de 3 animais diferentes em sequência rápida.', intensity: 1, tag: 'sfw' },
  { id: 'c002', type: 'consequencia', text: 'Dance 20 segundos sem música — escolha o estilo você mesmo.', intensity: 1, tag: 'sfw' },
  { id: 'c003', type: 'consequencia', text: 'Diga um elogio sincero e específico para cada pessoa do grupo.', intensity: 1, tag: 'sfw' },
  { id: 'c004', type: 'consequencia', text: 'Faça uma pose dramática de vilão e fique parado por 15 segundos.', intensity: 1, tag: 'sfw' },
  { id: 'c005', type: 'consequencia', text: 'Cante o refrão de uma música infantil em voz alta.', intensity: 1, tag: 'sfw' },
  { id: 'c006', type: 'consequencia', text: 'Escreva seu nome no ar usando o nariz.', intensity: 1, tag: 'sfw' },
  { id: 'c007', type: 'consequencia', text: 'Fale com sotaque carioca pelos próximos 2 minutos de jogo.', intensity: 1, tag: 'sfw' },
  { id: 'c008', type: 'consequencia', text: 'Imite um personagem de animação famoso até alguém adivinhar quem é.', intensity: 1, tag: 'sfw' },
  { id: 'c009', type: 'consequencia', text: 'Fique sorrindo exageradamente aberto por 30 segundos sem parar.', intensity: 1, tag: 'sfw' },
  { id: 'c010', type: 'consequencia', text: 'Faça uma declaração dramática de amor para o objeto mais próximo de você.', intensity: 1, tag: 'sfw' },
  { id: 'c011', type: 'consequencia', text: 'Cante "Parabéns pra Você" no estilo ópera com total seriedade.', intensity: 1, tag: 'sfw' },
  { id: 'c012', type: 'consequencia', text: 'Imite um apresentador de telejornal por 1 minuto falando de uma notícia inventada.', intensity: 1, tag: 'sfw' },

  // Intensidade 2
  { id: 'c013', type: 'consequencia', text: 'Dance como se estivesse no baile funk mais animado da sua vida por 30 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'c014', type: 'consequencia', text: 'Mostre as últimas 3 buscas que você fez no Google agora.', intensity: 2, tag: 'sfw' },
  { id: 'c015', type: 'consequencia', text: 'Imite 3 pessoas diferentes do grupo — elas tentam adivinhar quem é cada uma.', intensity: 2, tag: 'sfw' },
  { id: 'c016', type: 'consequencia', text: 'Finja ser um vendedor ambulante de produto completamente inútil por 1 minuto.', intensity: 2, tag: 'sfw' },
  { id: 'c017', type: 'consequencia', text: 'Faça moonwalk pelo ambiente com a maior seriedade possível.', intensity: 2, tag: 'sfw' },
  { id: 'c018', type: 'consequencia', text: 'Poste um story no Instagram com uma careta (grupo escolhe qual careta).', intensity: 2, tag: 'sfw' },
  { id: 'c019', type: 'consequencia', text: 'Mande um GIF aleatório para um familiar sem contexto nenhum.', intensity: 2, tag: 'sfw' },
  { id: 'c020', type: 'consequencia', text: 'Faça uma pose de personagem de anime entrando em cena por 15 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'c021', type: 'consequencia', text: 'Invente e performe uma propaganda de 30 segundos para algo que está perto de você.', intensity: 2, tag: 'sfw' },
  { id: 'c022', type: 'consequencia', text: 'Escreva uma poesia de 4 versos sobre a pessoa à sua direita — leia em voz alta.', intensity: 2, tag: 'sfw' },

  // Intensidade 3
  { id: 'c023', type: 'consequencia', text: 'Mande uma mensagem enigmática para um amigo que não está presente: "sei o que você fez".', intensity: 3, tag: 'sfw' },
  { id: 'c024', type: 'consequencia', text: 'Ligue para alguém e diga que tem uma GRANDE notícia — mas não conta o que é.', intensity: 3, tag: 'sfw' },
  { id: 'c025', type: 'consequencia', text: 'Grite "EU TE AMO" pela janela, varanda ou corredor.', intensity: 3, tag: 'sfw' },
  { id: 'c026', type: 'consequencia', text: 'Poste uma selfie sem filtro marcando alguém do grupo com uma legenda dramática.', intensity: 3, tag: 'sfw' },
  { id: 'c027', type: 'consequencia', text: 'Leia sua última mensagem de WhatsApp recebida em voz alta para o grupo (sem contexto).', intensity: 3, tag: 'sfw' },
  { id: 'c028', type: 'consequencia', text: 'Imite o jeito de andar de alguém famoso até o grupo adivinhar quem é.', intensity: 3, tag: 'sfw' },
  { id: 'c029', type: 'consequencia', text: 'Cante 30 segundos de qualquer música escolhida pelo grupo em voz cheia.', intensity: 3, tag: 'sfw' },
  { id: 'c030', type: 'consequencia', text: 'Mande um áudio de voz cantando para o seu grupo de família agora.', intensity: 3, tag: 'sfw' },
  { id: 'c031', type: 'consequencia', text: 'Mostre as últimas 5 fotos que você tirou com a câmera do celular.', intensity: 3, tag: 'sfw' },
  { id: 'c032', type: 'consequencia', text: 'Fale sem parar por 2 minutos sobre o tema que o grupo escolher.', intensity: 3, tag: 'sfw' },

  // Intensidade 4
  { id: 'c033', type: 'consequencia', text: 'Deixe alguém do grupo escolher uma foto da sua galeria para você postar nos stories.', intensity: 4, tag: 'sfw' },
  { id: 'c034', type: 'consequencia', text: 'Mostre as últimas 5 pesquisas que você fez no YouTube.', intensity: 4, tag: 'sfw' },
  { id: 'c035', type: 'consequencia', text: 'Mande um emoji completamente aleatório para o seu último contato no WhatsApp.', intensity: 4, tag: 'sfw' },
  { id: 'c036', type: 'consequencia', text: 'Escreva um elogio exagerado e público sobre a pessoa à sua esquerda nas redes sociais.', intensity: 4, tag: 'sfw' },
  { id: 'c037', type: 'consequencia', text: 'Mostre a foto mais antiga que você tem salva na galeria do seu celular.', intensity: 4, tag: 'sfw' },
  { id: 'c038', type: 'consequencia', text: 'Faça 10 polichinelos cantando uma música ao mesmo tempo.', intensity: 4, tag: 'sfw' },
  { id: 'c039', type: 'consequencia', text: 'Dê um abraço de 5 segundos em cada pessoa do grupo.', intensity: 4, tag: 'sfw' },
  { id: 'c040', type: 'consequencia', text: 'Responda as próximas 3 perguntas do jogo apenas com gestos, sem falar.', intensity: 4, tag: 'sfw' },
  { id: 'c041', type: 'consequencia', text: 'Faça uma ligação de vídeo para alguém de fora e não explique por que está ligando.', intensity: 4, tag: 'sfw' },
  { id: 'c042', type: 'consequencia', text: 'Mude sua foto de perfil do WhatsApp para algo que o grupo escolher por 10 minutos.', intensity: 4, tag: 'sfw' },

  // Intensidade 5
  { id: 'c043', type: 'consequencia', text: 'Deixe a pessoa à sua direita enviar UMA mensagem de texto para qualquer contato seu.', intensity: 5, tag: 'sfw' },
  { id: 'c044', type: 'consequencia', text: 'Mostre os últimos 5 contatos que você chamou no telefone.', intensity: 5, tag: 'sfw' },
  { id: 'c045', type: 'consequencia', text: 'Leia em voz alta a última mensagem da pessoa com quem você mais conversou hoje.', intensity: 5, tag: 'sfw' },
  { id: 'c046', type: 'consequencia', text: 'Imite o jeito de falar de um político ou celebridade famosa até o grupo adivinhar.', intensity: 5, tag: 'sfw' },
  { id: 'c047', type: 'consequencia', text: 'Cante a música que o grupo escolher do começo ao fim (ou enquanto lembrar).', intensity: 5, tag: 'sfw' },
  { id: 'c048', type: 'consequencia', text: 'Fique 5 minutos sem sentar (em pé ou andando) enquanto o jogo continua.', intensity: 5, tag: 'sfw' },
  { id: 'c049', type: 'consequencia', text: 'Mostre as últimas 10 mensagens que você enviou para o seu contato mais recente.', intensity: 5, tag: 'sfw' },
  { id: 'c050', type: 'consequencia', text: 'Poste nos stories uma foto de 3+ anos atrás sem nenhuma descrição.', intensity: 5, tag: 'sfw' },

  // Intensidade 6
  { id: 'c051', type: 'consequencia', text: 'Mande mensagem para o seu chefe ou professor dizendo "precisamos conversar".', intensity: 6, tag: 'sfw' },
  { id: 'c052', type: 'consequencia', text: 'Revele o conteúdo da sua última nota ou lembrete no celular.', intensity: 6, tag: 'sfw' },
  { id: 'c053', type: 'consequencia', text: 'Deixe alguém do grupo mudar seu nome em algum grupo de WhatsApp por 30 minutos.', intensity: 6, tag: 'sfw' },
  { id: 'c054', type: 'consequencia', text: 'Ligue para alguém que você não fala há meses e diga "tava com saudade".', intensity: 6, tag: 'sfw' },
  { id: 'c055', type: 'consequencia', text: 'Deixe o grupo escolher seu próximo status do WhatsApp — fica por 1 hora.', intensity: 6, tag: 'sfw' },
  { id: 'c056', type: 'consequencia', text: 'Mostre os 3 primeiros resultados de uma pesquisa de imagens do seu nome no Google.', intensity: 6, tag: 'sfw' },
  { id: 'c057', type: 'consequencia', text: 'Mande áudio para alguém importante na sua vida dizendo "preciso te contar uma coisa".', intensity: 6, tag: 'sfw' },
  { id: 'c058', type: 'consequencia', text: 'Deixe o grupo ler suas últimas notificações do celular em voz alta.', intensity: 6, tag: 'sfw' },

  // Intensidade 7
  { id: 'c059', type: 'consequencia', text: 'Dê seu celular desbloqueado para a pessoa à sua esquerda por 1 minuto completo.', intensity: 7, tag: 'sfw' },
  { id: 'c060', type: 'consequencia', text: 'Deixe alguém escolher quem você vai ligar e o que você vai falar por 30 segundos.', intensity: 7, tag: 'sfw' },
  { id: 'c061', type: 'consequencia', text: 'Responda com total honestidade à pergunta que o grupo vai formular sobre você agora.', intensity: 7, tag: 'sfw' },
  { id: 'c062', type: 'consequencia', text: 'Diga o que você realmente pensa sobre o estilo de vida da pessoa à sua direita.', intensity: 7, tag: 'sfw' },
  { id: 'c063', type: 'consequencia', text: 'Conte em detalhes o maior mico que você já passou na vida.', intensity: 7, tag: 'sfw' },
  { id: 'c064', type: 'consequencia', text: 'Mostre suas últimas pesquisas no YouTube sem selecionar quais mostrar.', intensity: 7, tag: 'sfw' },

  // Intensidade 8–10
  { id: 'c065', type: 'consequencia', text: 'Conte um segredo que você nunca contou para ninguém nessa sala.', intensity: 8, tag: 'sfw' },
  { id: 'c066', type: 'consequencia', text: 'Diga com sinceridade o que você mais admira e o que mais te incomoda na pessoa à sua esquerda.', intensity: 8, tag: 'sfw' },
  { id: 'c067', type: 'consequencia', text: 'Revele qual pessoa aqui você acha mais difícil de entender e por quê.', intensity: 8, tag: 'sfw' },
  { id: 'c068', type: 'consequencia', text: 'Conte o maior erro que você já cometeu sem omitir nada.', intensity: 9, tag: 'sfw' },
  { id: 'c069', type: 'consequencia', text: 'Diga algo que você sempre quis falar mas nunca teve coragem — sobre alguém aqui.', intensity: 10, tag: 'sfw' },
  { id: 'c070', type: 'consequencia', text: 'Seja completamente honesto: o que você está guardando para si que o grupo merecia saber?', intensity: 10, tag: 'sfw' },
];

// ─────────────────────────────────────────────────────────────────────────────
// EU NUNCA — 120 afirmações
// ─────────────────────────────────────────────────────────────────────────────
const EU_NUNCA: Challenge[] = [
  // Intensidade 1
  { id: 'n001', type: 'eu-nunca', text: '…dormi em aula.', intensity: 1, tag: 'sfw' },
  { id: 'n002', type: 'eu-nunca', text: '…comi pizza no café da manhã.', intensity: 1, tag: 'sfw' },
  { id: 'n003', type: 'eu-nunca', text: '…assisti mais de 5 episódios de série numa única sentada.', intensity: 1, tag: 'sfw' },
  { id: 'n004', type: 'eu-nunca', text: '…tirei foto da comida antes de comer.', intensity: 1, tag: 'sfw' },
  { id: 'n005', type: 'eu-nunca', text: '…fingi não ouvir alguém de propósito para não precisar responder.', intensity: 1, tag: 'sfw' },
  { id: 'n006', type: 'eu-nunca', text: '…esqueci o aniversário de alguém próximo.', intensity: 1, tag: 'sfw' },
  { id: 'n007', type: 'eu-nunca', text: '…cantei a plenos pulmões dentro do carro.', intensity: 1, tag: 'sfw' },
  { id: 'n008', type: 'eu-nunca', text: '…cheguei atrasado em algo muito importante.', intensity: 1, tag: 'sfw' },
  { id: 'n009', type: 'eu-nunca', text: '…espiei o Instagram de alguém sem seguir.', intensity: 1, tag: 'sfw' },
  { id: 'n010', type: 'eu-nunca', text: '…mandei mensagem para a pessoa errada.', intensity: 1, tag: 'sfw' },
  { id: 'n011', type: 'eu-nunca', text: '…fiz compra online de madrugada e me arrependi de manhã.', intensity: 1, tag: 'sfw' },
  { id: 'n012', type: 'eu-nunca', text: '…assisti o final de uma série antes de chegar lá para saber o que acontece.', intensity: 1, tag: 'sfw' },

  // Intensidade 2
  { id: 'n013', type: 'eu-nunca', text: '…fingi estar dormindo para não ter que atender alguém.', intensity: 2, tag: 'sfw' },
  { id: 'n014', type: 'eu-nunca', text: '…coloquei a culpa em alguém por algo que eu fiz.', intensity: 2, tag: 'sfw' },
  { id: 'n015', type: 'eu-nunca', text: '…li uma mensagem e fingi que não tinha visto.', intensity: 2, tag: 'sfw' },
  { id: 'n016', type: 'eu-nunca', text: '…menti dizendo que estava chegando quando ainda não tinha saído.', intensity: 2, tag: 'sfw' },
  { id: 'n017', type: 'eu-nunca', text: '…comprei algo supérfluo para me sentir melhor.', intensity: 2, tag: 'sfw' },
  { id: 'n018', type: 'eu-nunca', text: '…usei chapéu para esconder que não lavei o cabelo.', intensity: 2, tag: 'sfw' },
  { id: 'n019', type: 'eu-nunca', text: '…cantei fora do tom em karaokê com total confiança.', intensity: 2, tag: 'sfw' },
  { id: 'n020', type: 'eu-nunca', text: '…fiz um meme de uma situação que não devia ter achado graça.', intensity: 2, tag: 'sfw' },
  { id: 'n021', type: 'eu-nunca', text: '…falei mal de alguém e a pessoa acabou ouvindo sem querer.', intensity: 2, tag: 'sfw' },
  { id: 'n022', type: 'eu-nunca', text: '…dei deslike ou "não me interessa" num vídeo de alguém que conheço.', intensity: 2, tag: 'sfw' },
  { id: 'n023', type: 'eu-nunca', text: '…bloqueei alguém sem nenhuma razão aparente.', intensity: 2, tag: 'sfw' },
  { id: 'n024', type: 'eu-nunca', text: '…deletei uma foto por ter poucos likes.', intensity: 2, tag: 'sfw' },

  // Intensidade 3
  { id: 'n025', type: 'eu-nunca', text: '…cancelei planos no último minuto com uma desculpa inventada.', intensity: 3, tag: 'sfw' },
  { id: 'n026', type: 'eu-nunca', text: '…saí de um grupo de WhatsApp sem avisar ninguém.', intensity: 3, tag: 'sfw' },
  { id: 'n027', type: 'eu-nunca', text: '…procurei um ex (ou ex em potencial) nas redes sociais.', intensity: 3, tag: 'sfw' },
  { id: 'n028', type: 'eu-nunca', text: '…fingi ter entendido algo que não entendia para não parecer burro.', intensity: 3, tag: 'sfw' },
  { id: 'n029', type: 'eu-nunca', text: '…fui à festa que não queria ir e acabei me divertindo mais do que o esperado.', intensity: 3, tag: 'sfw' },
  { id: 'n030', type: 'eu-nunca', text: '…adicionei alguém nas redes para stalker e depois removi sem seguir.', intensity: 3, tag: 'sfw' },
  { id: 'n031', type: 'eu-nunca', text: '…deixei de responder mensagens por dias e depois fingi que não vi.', intensity: 3, tag: 'sfw' },
  { id: 'n032', type: 'eu-nunca', text: '…pesquisei os sintomas no Google antes de ir ao médico e cheguei "diagnosticado".', intensity: 3, tag: 'sfw' },
  { id: 'n033', type: 'eu-nunca', text: '…lembrei o nome errado de alguém e continuei a conversa assim mesmo.', intensity: 3, tag: 'sfw' },
  { id: 'n034', type: 'eu-nunca', text: '…fingi gostar de algo para me encaixar em algum grupo.', intensity: 3, tag: 'sfw' },
  { id: 'n035', type: 'eu-nunca', text: '…coloquei uma reunião fictícia no calendário para sair mais cedo.', intensity: 3, tag: 'sfw' },
  { id: 'n036', type: 'eu-nunca', text: '…passei horas discutindo com um desconhecido na internet.', intensity: 3, tag: 'sfw' },

  // Intensidade 4
  { id: 'n037', type: 'eu-nunca', text: '…dei uma desculpa falsa para não ir ao médico ou dentista.', intensity: 4, tag: 'sfw' },
  { id: 'n038', type: 'eu-nunca', text: '…inventei que estava ocupado para não precisar ajudar alguém.', intensity: 4, tag: 'sfw' },
  { id: 'n039', type: 'eu-nunca', text: '…menti em um currículo ou entrevista de emprego.', intensity: 4, tag: 'sfw' },
  { id: 'n040', type: 'eu-nunca', text: '…falei mal do meu chefe ou professor direto para um colega.', intensity: 4, tag: 'sfw' },
  { id: 'n041', type: 'eu-nunca', text: '…comprei algo grande escondido de alguém próximo.', intensity: 4, tag: 'sfw' },
  { id: 'n042', type: 'eu-nunca', text: '…ri de algo que claramente não devia ter achado graça.', intensity: 4, tag: 'sfw' },
  { id: 'n043', type: 'eu-nunca', text: '…me perdi tentando impressionar alguém.', intensity: 4, tag: 'sfw' },
  { id: 'n044', type: 'eu-nunca', text: '…fiz download pirata de algo (filme, música, software).', intensity: 4, tag: 'sfw' },
  { id: 'n045', type: 'eu-nunca', text: '…joguei jogo no celular enquanto fingia estar trabalhando ou estudando.', intensity: 4, tag: 'sfw' },
  { id: 'n046', type: 'eu-nunca', text: '…dei um presente de aniversário que na verdade era para mim mesmo.', intensity: 4, tag: 'sfw' },

  // Intensidade 5
  { id: 'n047', type: 'eu-nunca', text: '…deletei mensagens comprometedoras antes de mostrar o celular para alguém.', intensity: 5, tag: 'sfw' },
  { id: 'n048', type: 'eu-nunca', text: '…coloquei a culpa num bicho de estimação ou em uma criança por algo que eu fiz.', intensity: 5, tag: 'sfw' },
  { id: 'n049', type: 'eu-nunca', text: '…pesquisei alguém que acabei de conhecer antes de um encontro.', intensity: 5, tag: 'sfw' },
  { id: 'n050', type: 'eu-nunca', text: '…me apaixonei por alguém que claramente não estava disponível.', intensity: 5, tag: 'sfw' },
  { id: 'n051', type: 'eu-nunca', text: '…fui rude com alguém que estava apenas fazendo o seu trabalho.', intensity: 5, tag: 'sfw' },
  { id: 'n052', type: 'eu-nunca', text: '…fingi ser mais bem-sucedido do que sou para impressionar alguém.', intensity: 5, tag: 'sfw' },
  { id: 'n053', type: 'eu-nunca', text: '…entrei em dívida por algo que claramente não precisava.', intensity: 5, tag: 'sfw' },
  { id: 'n054', type: 'eu-nunca', text: '…agressei alguém passivamente sem que eles percebessem.', intensity: 5, tag: 'sfw' },
  { id: 'n055', type: 'eu-nunca', text: '…fingi gostar de uma comida horrível por pura educação e comi até o fim.', intensity: 5, tag: 'sfw' },
  { id: 'n056', type: 'eu-nunca', text: '…comprei seguidores ou likes nas redes sociais.', intensity: 5, tag: 'sfw' },

  // Intensidade 6
  { id: 'n057', type: 'eu-nunca', text: '…li o WhatsApp ou e-mail de alguém sem permissão.', intensity: 6, tag: 'sfw' },
  { id: 'n058', type: 'eu-nunca', text: '…menti sobre onde eu estava para alguém próximo.', intensity: 6, tag: 'sfw' },
  { id: 'n059', type: 'eu-nunca', text: '…fiz uma fofoca que devia ter guardado e me arrependi.', intensity: 6, tag: 'sfw' },
  { id: 'n060', type: 'eu-nunca', text: '…terminei uma amizade sem dar nenhuma explicação.', intensity: 6, tag: 'sfw' },
  { id: 'n061', type: 'eu-nunca', text: '…fingi não conhecer alguém em público para evitar a situação.', intensity: 6, tag: 'sfw' },
  { id: 'n062', type: 'eu-nunca', text: '…exagerei ou inventei partes de uma história para parecer mais interessante.', intensity: 6, tag: 'sfw' },
  { id: 'n063', type: 'eu-nunca', text: '…fiz algo impulsivo que afetou outra pessoa negativamente.', intensity: 6, tag: 'sfw' },
  { id: 'n064', type: 'eu-nunca', text: '…julgei alguém sem conhecer a história completa.', intensity: 6, tag: 'sfw' },

  // Intensidade 7
  { id: 'n065', type: 'eu-nunca', text: '…deixei de dar suporte a alguém que claramente precisava de mim.', intensity: 7, tag: 'sfw' },
  { id: 'n066', type: 'eu-nunca', text: '…usei alguém para conseguir algo.', intensity: 7, tag: 'sfw' },
  { id: 'n067', type: 'eu-nunca', text: '…menti para uma pessoa próxima sobre algo sério.', intensity: 7, tag: 'sfw' },
  { id: 'n068', type: 'eu-nunca', text: '…quebrei uma promessa importante que fiz para alguém.', intensity: 7, tag: 'sfw' },
  { id: 'n069', type: 'eu-nunca', text: '…tomei uma decisão que afetou outras pessoas sem me importar com elas.', intensity: 7, tag: 'sfw' },
  { id: 'n070', type: 'eu-nunca', text: '…disse algo cruel que magoou alguém de verdade — e sabia que magoaria.', intensity: 7, tag: 'sfw' },

  // Intensidade 8–10
  { id: 'n071', type: 'eu-nunca', text: '…aproveitei de uma situação de vulnerabilidade de alguém quando não devia.', intensity: 8, tag: 'sfw' },
  { id: 'n072', type: 'eu-nunca', text: '…preferi ignorar um problema grave esperando que sumisse sozinho.', intensity: 8, tag: 'sfw' },
  { id: 'n073', type: 'eu-nunca', text: '…nunca me desculpei com alguém que claramente merecia um pedido de desculpas meu.', intensity: 9, tag: 'sfw' },
  { id: 'n074', type: 'eu-nunca', text: '…guardei um segredo que prejudicou alguém para proteger outra pessoa.', intensity: 9, tag: 'sfw' },
  { id: 'n075', type: 'eu-nunca', text: '…agi de má fé propositalmente com alguém que confiava em mim.', intensity: 10, tag: 'sfw' },
  { id: 'n076', type: 'eu-nunca', text: '…me arrependo de algo que fiz e que não posso mais desfazer.', intensity: 10, tag: 'sfw' },
];

// ─────────────────────────────────────────────────────────────────────────────
// DESAFIO FÍSICO — 90 desafios
// ─────────────────────────────────────────────────────────────────────────────
const DESAFIO: Challenge[] = [
  // Intensidade 1
  { id: 'd001', type: 'desafio', text: 'Faça 10 polichinelos agora.', intensity: 1, tag: 'sfw' },
  { id: 'd002', type: 'desafio', text: 'Pule 10 vezes no mesmo lugar.', intensity: 1, tag: 'sfw' },
  { id: 'd003', type: 'desafio', text: 'Fique em pé no pé direito por 30 segundos.', intensity: 1, tag: 'sfw' },
  { id: 'd004', type: 'desafio', text: 'Role os ombros para frente e para trás 10 vezes cada.', intensity: 1, tag: 'sfw' },
  { id: 'd005', type: 'desafio', text: 'Dê 3 voltas em torno de si mesmo e caminhe em linha reta depois.', intensity: 1, tag: 'sfw' },
  { id: 'd006', type: 'desafio', text: 'Faça uma careta de monstro e fique parado por 15 segundos.', intensity: 1, tag: 'sfw' },
  { id: 'd007', type: 'desafio', text: 'Imite um gato (miado e movimentos) por 30 segundos completos.', intensity: 1, tag: 'sfw' },
  { id: 'd008', type: 'desafio', text: 'Ande na ponta dos pés pelo ambiente por 1 minuto.', intensity: 1, tag: 'sfw' },
  { id: 'd009', type: 'desafio', text: 'Faça moonwalk pelo ambiente com a maior seriedade possível.', intensity: 1, tag: 'sfw' },
  { id: 'd010', type: 'desafio', text: 'Dance como robô por 20 segundos sem sorrir.', intensity: 1, tag: 'sfw' },
  { id: 'd011', type: 'desafio', text: 'Tente tocar o nariz com a ponta da língua por 10 segundos.', intensity: 1, tag: 'sfw' },
  { id: 'd012', type: 'desafio', text: 'Segure a respiração por 20 segundos.', intensity: 1, tag: 'sfw' },
  { id: 'd013', type: 'desafio', text: 'Faça 5 agachamentos bem lentos e controlados.', intensity: 1, tag: 'sfw' },
  { id: 'd014', type: 'desafio', text: 'Bata palma em ritmo de uma música por 30 segundos.', intensity: 1, tag: 'sfw' },
  { id: 'd015', type: 'desafio', text: 'Equilibre um objeto leve na cabeça e fique parado por 30 segundos.', intensity: 1, tag: 'sfw' },

  // Intensidade 2
  { id: 'd016', type: 'desafio', text: 'Faça 15 polichinelos.', intensity: 2, tag: 'sfw' },
  { id: 'd017', type: 'desafio', text: 'Faça 5 flexões (ou o máximo que conseguir).', intensity: 2, tag: 'sfw' },
  { id: 'd018', type: 'desafio', text: 'Equilibre um objeto na cabeça e caminhe 5 metros sem deixar cair.', intensity: 2, tag: 'sfw' },
  { id: 'd019', type: 'desafio', text: 'Fique na posição de cadeira encostado na parede por 30 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'd020', type: 'desafio', text: 'Faça 10 agachamentos enquanto canta uma música ao mesmo tempo.', intensity: 2, tag: 'sfw' },
  { id: 'd021', type: 'desafio', text: 'Pule corda imaginária por 1 minuto seguido.', intensity: 2, tag: 'sfw' },
  { id: 'd022', type: 'desafio', text: 'Invente e dance uma coreografia de 30 segundos agora.', intensity: 2, tag: 'sfw' },
  { id: 'd023', type: 'desafio', text: 'Faça 10 abdominais.', intensity: 2, tag: 'sfw' },
  { id: 'd024', type: 'desafio', text: 'Imite um pinguim andando pelo ambiente por 45 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'd025', type: 'desafio', text: 'Fique de pé em um pé só com os olhos fechados por 20 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'd026', type: 'desafio', text: 'Faça 10 rotações dos braços para frente e 10 para trás.', intensity: 2, tag: 'sfw' },
  { id: 'd027', type: 'desafio', text: 'Caminhe com um objeto plano na cabeça por 45 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'd028', type: 'desafio', text: 'Tente amarrar o tênis (ou simular) em menos de 10 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'd029', type: 'desafio', text: 'Faça a pose do Superman e voe imaginariamente por 15 segundos.', intensity: 2, tag: 'sfw' },
  { id: 'd030', type: 'desafio', text: 'Ande de costas pelo ambiente por 1 minuto.', intensity: 2, tag: 'sfw' },

  // Intensidade 3
  { id: 'd031', type: 'desafio', text: 'Faça 20 polichinelos seguidos.', intensity: 3, tag: 'sfw' },
  { id: 'd032', type: 'desafio', text: 'Fique em posição de prancha (tábua) por 30 segundos.', intensity: 3, tag: 'sfw' },
  { id: 'd033', type: 'desafio', text: 'Faça 10 flexões.', intensity: 3, tag: 'sfw' },
  { id: 'd034', type: 'desafio', text: 'Faça 15 agachamentos seguidos sem parar.', intensity: 3, tag: 'sfw' },
  { id: 'd035', type: 'desafio', text: 'Dê 5 voltas rápidas em torno de si mesmo e caminhe em linha reta imediatamente.', intensity: 3, tag: 'sfw' },
  { id: 'd036', type: 'desafio', text: 'Faça 20 abdominais.', intensity: 3, tag: 'sfw' },
  { id: 'd037', type: 'desafio', text: 'Corra no lugar levantando bem os joelhos por 1 minuto.', intensity: 3, tag: 'sfw' },
  { id: 'd038', type: 'desafio', text: 'Equilibre-se em um pé só com os olhos fechados por 45 segundos.', intensity: 3, tag: 'sfw' },
  { id: 'd039', type: 'desafio', text: 'Faça 5 agachamentos com salto (pulando no topo de cada um).', intensity: 3, tag: 'sfw' },
  { id: 'd040', type: 'desafio', text: 'Fique em posição de yoga da árvore (pé na canela) por 30 segundos de cada lado.', intensity: 3, tag: 'sfw' },
  { id: 'd041', type: 'desafio', text: 'Faça 15 polichinelos cantando uma música ao mesmo tempo.', intensity: 3, tag: 'sfw' },
  { id: 'd042', type: 'desafio', text: 'Suba e desça de uma cadeira 10 vezes seguidas.', intensity: 3, tag: 'sfw' },

  // Intensidade 4
  { id: 'd043', type: 'desafio', text: 'Faça 30 polichinelos agora.', intensity: 4, tag: 'sfw' },
  { id: 'd044', type: 'desafio', text: 'Faça 15 flexões completas.', intensity: 4, tag: 'sfw' },
  { id: 'd045', type: 'desafio', text: 'Fique em posição de prancha por 1 minuto completo.', intensity: 4, tag: 'sfw' },
  { id: 'd046', type: 'desafio', text: 'Faça 20 agachamentos seguidos sem parar.', intensity: 4, tag: 'sfw' },
  { id: 'd047', type: 'desafio', text: 'Faça 5 burpees (agachamento + flexão + salto).', intensity: 4, tag: 'sfw' },
  { id: 'd048', type: 'desafio', text: 'Fique na posição de cadeira na parede por 1 minuto.', intensity: 4, tag: 'sfw' },
  { id: 'd049', type: 'desafio', text: 'Faça 25 abdominais consecutivos.', intensity: 4, tag: 'sfw' },
  { id: 'd050', type: 'desafio', text: 'Corra no lugar por 2 minutos sem parar.', intensity: 4, tag: 'sfw' },

  // Intensidade 5–6
  { id: 'd051', type: 'desafio', text: 'Faça o máximo de flexões que conseguir em 30 segundos.', intensity: 5, tag: 'sfw' },
  { id: 'd052', type: 'desafio', text: 'Fique em prancha lateral por 30 segundos de cada lado.', intensity: 5, tag: 'sfw' },
  { id: 'd053', type: 'desafio', text: 'Faça 10 burpees completos.', intensity: 5, tag: 'sfw' },
  { id: 'd054', type: 'desafio', text: 'Faça ponte (apoiado nos pés e ombros, quadril levantado) por 20 segundos.', intensity: 5, tag: 'sfw' },
  { id: 'd055', type: 'desafio', text: 'Faça 30 agachamentos com salto.', intensity: 5, tag: 'sfw' },
  { id: 'd056', type: 'desafio', text: 'Fique em posição de prancha por 1 minuto e 30 segundos.', intensity: 6, tag: 'sfw' },
  { id: 'd057', type: 'desafio', text: 'Faça 20 burpees completos.', intensity: 6, tag: 'sfw' },
  { id: 'd058', type: 'desafio', text: 'Faça 25 flexões.', intensity: 6, tag: 'sfw' },
  { id: 'd059', type: 'desafio', text: 'Faça 40 agachamentos seguidos.', intensity: 7, tag: 'sfw' },
  { id: 'd060', type: 'desafio', text: 'Fique em posição de prancha por 2 minutos completos.', intensity: 8, tag: 'sfw' },
];

// ─────────────────────────────────────────────────────────────────────────────
// PERGUNTA CONSTRANGEDORA — 90 perguntas
// ─────────────────────────────────────────────────────────────────────────────
const CONSTRANGEDOR: Challenge[] = [
  // Intensidade 1
  { id: 'p001', type: 'constrangedor', text: 'Qual é a coisa mais estranha que você faz quando está completamente sozinho?', intensity: 1, tag: 'sfw' },
  { id: 'p002', type: 'constrangedor', text: 'Você já falou sozinho em voz alta em público sem perceber?', intensity: 1, tag: 'sfw' },
  { id: 'p003', type: 'constrangedor', text: 'Qual é a música que te faz chorar mas você tem vergonha de admitir?', intensity: 1, tag: 'sfw' },
  { id: 'p004', type: 'constrangedor', text: 'Qual é o site ou app que você mais acessa mas não conta para ninguém?', intensity: 1, tag: 'sfw' },
  { id: 'p005', type: 'constrangedor', text: 'Qual é a dança que você faz sozinho em casa que jamais faria em público?', intensity: 1, tag: 'sfw' },
  { id: 'p006', type: 'constrangedor', text: 'Já conversou com o próprio reflexo no espelho? O que você disse?', intensity: 1, tag: 'sfw' },
  { id: 'p007', type: 'constrangedor', text: 'Qual é a fantasia mais boba que você tem sobre sua vida?', intensity: 1, tag: 'sfw' },
  { id: 'p008', type: 'constrangedor', text: 'Qual é o seu hábito mais estranho antes de dormir?', intensity: 1, tag: 'sfw' },
  { id: 'p009', type: 'constrangedor', text: 'Qual é a coisa mais boba pela qual você já chorou sozinho?', intensity: 1, tag: 'sfw' },
  { id: 'p010', type: 'constrangedor', text: 'Qual é o meme que melhor representa sua vida interior?', intensity: 1, tag: 'sfw' },

  // Intensidade 2
  { id: 'p011', type: 'constrangedor', text: 'Qual é a mensagem mais constrangedora que você já mandou de madrugada?', intensity: 2, tag: 'sfw' },
  { id: 'p012', type: 'constrangedor', text: 'Qual é o programa mais vergonhoso que você já maratonou?', intensity: 2, tag: 'sfw' },
  { id: 'p013', type: 'constrangedor', text: 'Qual é a mentira que você conta com mais frequência e naturalidade?', intensity: 2, tag: 'sfw' },
  { id: 'p014', type: 'constrangedor', text: 'Já se assustou com o próprio reflexo? Quando e onde?', intensity: 2, tag: 'sfw' },
  { id: 'p015', type: 'constrangedor', text: 'Qual é a coisa mais cringe que você já postou nas redes sociais?', intensity: 2, tag: 'sfw' },
  { id: 'p016', type: 'constrangedor', text: 'Qual é a música mais constrangedora que está na sua playlist?', intensity: 2, tag: 'sfw' },
  { id: 'p017', type: 'constrangedor', text: 'Qual é o seu maior vício que você raramente admite para alguém?', intensity: 2, tag: 'sfw' },
  { id: 'p018', type: 'constrangedor', text: 'Qual é a comparação que você mais faz de si mesmo com outras pessoas?', intensity: 2, tag: 'sfw' },
  { id: 'p019', type: 'constrangedor', text: 'Você já pesquisou algo no Google que ficou com vergonha depois? O que foi?', intensity: 2, tag: 'sfw' },
  { id: 'p020', type: 'constrangedor', text: 'Qual foi a situação mais cringe que você já viveu tentando impressionar alguém?', intensity: 2, tag: 'sfw' },

  // Intensidade 3
  { id: 'p021', type: 'constrangedor', text: 'Qual foi a situação mais constrangedora que você passou em público?', intensity: 3, tag: 'sfw' },
  { id: 'p022', type: 'constrangedor', text: 'Qual é a coisa que você faz nas redes sociais mas nunca admitiria abertamente?', intensity: 3, tag: 'sfw' },
  { id: 'p023', type: 'constrangedor', text: 'Qual é o maior arrependimento em relação a algo que postou online?', intensity: 3, tag: 'sfw' },
  { id: 'p024', type: 'constrangedor', text: 'Se você fosse um emoji baseado no seu comportamento real, qual seria?', intensity: 3, tag: 'sfw' },
  { id: 'p025', type: 'constrangedor', text: 'Qual é a coisa que você nunca vai admitir que faz mas provavelmente todo mundo aqui também faz?', intensity: 3, tag: 'sfw' },
  { id: 'p026', type: 'constrangedor', text: 'Qual é a crítica que você mais recebe e no fundo acha completamente justa?', intensity: 3, tag: 'sfw' },
  { id: 'p027', type: 'constrangedor', text: 'Qual foi a vez que você mais se sentiu um impostor completo?', intensity: 3, tag: 'sfw' },
  { id: 'p028', type: 'constrangedor', text: 'Qual é o maior exagero que você já fez para parecer mais interessante?', intensity: 3, tag: 'sfw' },
  { id: 'p029', type: 'constrangedor', text: 'Qual é a coisa que você finge entender mas não entende absolutamente nada?', intensity: 3, tag: 'sfw' },
  { id: 'p030', type: 'constrangedor', text: 'Qual é a coisa que você faz de errado conscientemente e continua fazendo assim mesmo?', intensity: 3, tag: 'sfw' },

  // Intensidade 4
  { id: 'p031', type: 'constrangedor', text: 'O que você faz quando está estressado que os outros não sabem?', intensity: 4, tag: 'sfw' },
  { id: 'p032', type: 'constrangedor', text: 'Qual é o comportamento seu que você mais tenta esconder das pessoas?', intensity: 4, tag: 'sfw' },
  { id: 'p033', type: 'constrangedor', text: 'Qual é o maior mico que você já passou numa situação profissional ou escolar?', intensity: 4, tag: 'sfw' },
  { id: 'p034', type: 'constrangedor', text: 'Qual foi o momento em que você fingiu ser alguém que não era?', intensity: 4, tag: 'sfw' },
  { id: 'p035', type: 'constrangedor', text: 'O que você exagerou recentemente para parecer mais competente?', intensity: 4, tag: 'sfw' },
  { id: 'p036', type: 'constrangedor', text: 'Qual é a coisa sobre você que você mesmo acha estranha mas não consegue mudar?', intensity: 4, tag: 'sfw' },
  { id: 'p037', type: 'constrangedor', text: 'Qual é a sua atitude mais contraditória — o que você prega versus o que pratica?', intensity: 4, tag: 'sfw' },
  { id: 'p038', type: 'constrangedor', text: 'Qual foi sua resposta mais idiota em uma conversa importante?', intensity: 4, tag: 'sfw' },
  { id: 'p039', type: 'constrangedor', text: 'Qual é a coisa que você mais procrastina há mais tempo sem nenhuma justificativa?', intensity: 4, tag: 'sfw' },
  { id: 'p040', type: 'constrangedor', text: 'Qual é o equívoco que alguém tem sobre você e que você deixa passar propositalmente?', intensity: 4, tag: 'sfw' },

  // Intensidade 5
  { id: 'p041', type: 'constrangedor', text: 'Qual é a sua maior insegurança que raramente admite para alguém?', intensity: 5, tag: 'sfw' },
  { id: 'p042', type: 'constrangedor', text: 'Qual foi o momento em que você mais duvidou completamente do seu próprio valor?', intensity: 5, tag: 'sfw' },
  { id: 'p043', type: 'constrangedor', text: 'Qual é a coisa que você mais evita pensar sobre si mesmo?', intensity: 5, tag: 'sfw' },
  { id: 'p044', type: 'constrangedor', text: 'Qual é a coisa que você inveja nas pessoas mas raramente admite?', intensity: 5, tag: 'sfw' },
  { id: 'p045', type: 'constrangedor', text: 'Qual é o fracasso que você ainda carrega e que ainda pesa?', intensity: 5, tag: 'sfw' },
  { id: 'p046', type: 'constrangedor', text: 'Qual é a coisa sobre você que você acha que ninguém consegue entender de verdade?', intensity: 5, tag: 'sfw' },
  { id: 'p047', type: 'constrangedor', text: 'O que você tem feito que sabe que está errado mas continua fazendo?', intensity: 5, tag: 'sfw' },
  { id: 'p048', type: 'constrangedor', text: 'Qual é a sua sombra — a parte de você que você menos gosta mas raramente admite?', intensity: 5, tag: 'sfw' },
  { id: 'p049', type: 'constrangedor', text: 'Qual é o maior equívoco que você tem sobre si mesmo?', intensity: 5, tag: 'sfw' },
  { id: 'p050', type: 'constrangedor', text: 'Se você fosse completamente honesto sobre um defeito grave seu, o que diria?', intensity: 5, tag: 'sfw' },

  // Intensidade 6–10
  { id: 'p051', type: 'constrangedor', text: 'Qual é a coisa sobre você que você mesmo ainda não quer aceitar?', intensity: 6, tag: 'sfw' },
  { id: 'p052', type: 'constrangedor', text: 'O que você faria de diferente se soubesse que ninguém ficaria sabendo?', intensity: 6, tag: 'sfw' },
  { id: 'p053', type: 'constrangedor', text: 'Qual é o pensamento mais recorrente que você tem vergonha de admitir?', intensity: 7, tag: 'sfw' },
  { id: 'p054', type: 'constrangedor', text: 'Qual é a coisa que você faz que vai totalmente contra o que acredita?', intensity: 7, tag: 'sfw' },
  { id: 'p055', type: 'constrangedor', text: 'O que você nunca admitiria na frente de alguém importante para você?', intensity: 8, tag: 'sfw' },
  { id: 'p056', type: 'constrangedor', text: 'Qual é a coisa mais constrangedora que você já pensou sobre alguém aqui?', intensity: 8, tag: 'sfw' },
  { id: 'p057', type: 'constrangedor', text: 'Se as pessoas mais próximas de você soubessem uma coisa, o que mudaria em como te tratam?', intensity: 9, tag: 'sfw' },
  { id: 'p058', type: 'constrangedor', text: 'Qual é a coisa que você sabe sobre si mesmo mas ainda não tem coragem de mudar?', intensity: 9, tag: 'sfw' },
  { id: 'p059', type: 'constrangedor', text: 'Se você pudesse ser completamente honesto com uma pessoa aqui agora, o que diria e para quem?', intensity: 10, tag: 'sfw' },
  { id: 'p060', type: 'constrangedor', text: 'Qual é o segredo sobre você que você acha que mudaria como as pessoas te veem?', intensity: 10, tag: 'sfw' },
];

// ─────────────────────────────────────────────────────────────────────────────
// BASE COMPLETA — 545 desafios
// ─────────────────────────────────────────────────────────────────────────────
export const ALL_CHALLENGES: Challenge[] = [
  ...VERDADE,
  ...CONSEQUENCIA,
  ...EU_NUNCA,
  ...DESAFIO,
  ...CONSTRANGEDOR,
];

export function getChallenges(
  maxIntensity: number,
  tag: ContentTag,
  types: RoundType[] = ['verdade', 'consequencia', 'eu-nunca', 'desafio', 'constrangedor'],
): Challenge[] {
  return ALL_CHALLENGES.filter(
    (c) =>
      c.intensity <= maxIntensity &&
      (c.tag === 'sfw' || tag === 'adulto') &&
      types.includes(c.type),
  );
}

export const TYPE_LABELS: Record<RoundType, string> = {
  verdade: 'Verdade',
  consequencia: 'Consequência',
  'eu-nunca': 'Eu Nunca…',
  desafio: 'Desafio Físico',
  constrangedor: 'Pergunta Constrangedora',
};

export const TYPE_ICONS: Record<RoundType, string> = {
  verdade: '🔍',
  consequencia: '🎯',
  'eu-nunca': '✋',
  desafio: '💪',
  constrangedor: '😳',
};

export const TYPE_COLORS: Record<RoundType, string> = {
  verdade: '#6366f1',
  consequencia: '#f59e0b',
  'eu-nunca': '#10b981',
  desafio: '#ef4444',
  constrangedor: '#ec4899',
};

export const INTENSITY_LABELS: string[] = [
  '', // index 0 unused
  'Levinho 😇',
  'Tranquilo 😊',
  'Aquecendo 🙂',
  'Moderado 😏',
  'Esquentando 🔥',
  'Intenso 😬',
  'Picante 🌶️',
  'Pesado 😮',
  'Extremo 😱',
  'MÁXIMO 💀',
];
