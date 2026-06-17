-- Migration: import properties (text fields only, images excluded)
-- Run in: Supabase Dashboard > SQL Editor

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  '0569887a-ba1b-4eb2-8e8b-162519157582',
  'Modelo 08 - Casa Suit 3 Quartos',
  ' São 03 quartos bem distribuídos, proporcionando conforto para casal e crianças. ',
  '<p>Esta aconchegante casa térrea de <strong>70,00 m²</strong> foi planejada para oferecer praticidade e conforto em todos os ambientes. A planta privilegia a integração da área social, com <strong>sala e cozinha</strong> em conceito aberto, favorecendo a convivência da família e tornando o espaço ideal para receber amigos.</p><p>Na área íntima, são <strong>03 quartos</strong> bem distribuídos, proporcionando conforto para casal, crianças ou até mesmo um home office. A casa conta ainda com <strong>02 banheiros</strong>, estrategicamente posicionados para atender tanto a área social quanto a área íntima.</p><p>A fachada e a disposição dos ambientes valorizam a <strong>varanda encantadora</strong>, perfeita para momentos de descanso, leitura ou aquele café no fim de tarde.</p><p><strong>Composição do imóvel (itens incluídos):</strong></p><ul><li><p>Sala</p></li><li><p>Cozinha</p></li><li><p>03 quartos</p></li><li><p>02 banheiros</p></li><li><p>Varanda</p></li></ul><p><strong>Itens adicionais (não inclusos no preço, contratados à parte):</strong></p><ul><li><p><strong>Churrasqueira</strong> – pode ser adicionada como espaço gourmet para seus momentos de lazer.</p></li><li><p><strong>Garagem</strong> – possibilidade de execução de vaga coberta conforme necessidade do cliente.</p></li><li><p><strong>Muro</strong> – construção de fechamento completo do lote para maior segurança e privacidade.</p></li></ul><p>Esses itens são opcionais e podem ser incluídos mediante acréscimo de valor, permitindo personalizar o imóvel de acordo com o seu projeto de vida.</p><p></p><p><strong>Confira as encantadoras opções disponíveis para facilitar sua entrada:</strong></p><p>✅ <strong>FGTS</strong>: Utilize o saldo do FGTS para reduzir ou quitar o valor da entrada.<br>✅ <strong>Material de Construção</strong>: Pode ser empregado como parte da entrada.<br>✅ <strong>Boleto</strong>: Parcelamos a entrada em até 6 vezes.<br>✅ <strong>Cartão de Crédito</strong>: Pagamento facilitado em até 12 vezes.<br>✅ <strong>Moto ou Carro</strong>: Ofereça seu veículo como parte da entrada.<br>✅ <strong>Lote</strong>: Se você já possui um lote, ele pode ser usado para quitar a entrada (mediante avaliação).<br>✅ <strong>Dinheiro</strong>: Utilize aquele valor guardado para realizar o sonho da casa própria.</p>',
  'Setor: Vitoria, Primavera e Solar das Aguas',
  3,
  2,
  1,
  70,
  'A partir de R$ 240.000,00',
  'active',
  NULL,
  '{}'::jsonb,
  NULL,
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  '08c7ba15-f53e-4424-84e3-9e49c14a7512',
  'Modelo 02 – Design Vertical',
  'Projeto moderno com fachada em concreto e painel de madeira vertical.',
  'O Modelo 02 apresenta um design arrojado com destaque para o painel vertical em madeira cumaru que contrasta com a fachada em concreto. 

Hall de entrada que organiza o acesso à área social. Sala de TV integrada à cozinha americana, criando um espaço amplo e funcional para receber família e amigos. Circulação central que distribui os acessos aos 2 dormitórios, ao banheiro social e à lavanderia, garantindo privacidade e praticidade no dia a dia. Lavanderia independente, em local reservado, evitando interferência na área social. Todo o projeto foi pensado para garantir boa ventilação cruzada e iluminação natural em todos os cômodos, reduzindo o uso de luz artificial e proporcionando mais conforto térmico.

Ficha técnica do imóvel:

2 dormitórios bem dimensionados
1 banheiro social
Sala de TV integrada à cozinha americana
Lavanderia independente
Garagem para 2 carros em linha (Descoberta)
Circulação lateral, facilitando manutenção e futuras ampliações

Arquitetura contemporânea, com possibilidade de crescimento da casa conforme a família e as necessidades aumentarem

Disponível em lotes de:  5 x 30 m e 6 x 30 m

Para facilitar o acesso à casa própria, o projeto aceita diversas formas de composição de entrada:
FGTS – Use seu saldo para reduzir ou até quitar o valor da entrada.
Material de construção – Pode ser utilizado como parte da entrada.
Boleto – Possibilidade de parcelar a entrada em até 6 vezes no boleto.
Cartão de crédito – Pagamento facilitado em até 12 vezes na entrada.
Moto ou carro – Seu veículo pode entrar como parte do valor de entrada (mediante avaliação).
Lote – Já possui um lote? Ele pode ser utilizado para quitar a entrada (mediante avaliação).
Dinheiro – Utilize aquele valor guardado para garantir sua casa própria.

EXCLUSIVO CAIXA',
  'Setor: Alecrim, Primavera, Solar das Aguas, Triunfo',
  2,
  1,
  2,
  65,
  NULL,
  'active',
  NULL,
  '{}'::jsonb,
  NULL,
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  'f9285ac9-5064-4876-b75a-3c0b9539073d',
  'Modelo 04 – Fachada Premium',
  'Casa com revestimento em madeira natural e acabamento sofisticado',
  'O Modelo 04 é perfeito para quem busca sofisticação e aconchego. A fachada com painel em madeira natural ripada traz calor e elegância ao projeto.

Ficha técnica do imóvel:

2 dormitórios bem dimensionados
1 banheiro social
Sala de TV integrada à cozinha americana
Lavanderia independente
Garagem para 2 carros em linha (Descoberta)
Circulação lateral, facilitando manutenção e futuras ampliações

Arquitetura contemporânea, com possibilidade de crescimento da casa conforme a família e as necessidades aumentarem.

Disponível em lotes de:  5 x 30 m e 6 x 30 m

Para facilitar o acesso à casa própria, o projeto aceita diversas formas de composição de entrada:
FGTS – Use seu saldo para reduzir ou até quitar o valor da entrada.
Material de construção – Pode ser utilizado como parte da entrada.
Boleto – Possibilidade de parcelar a entrada em até 6 vezes no boleto.
Cartão de crédito – Pagamento facilitado em até 12 vezes na entrada.
Moto ou carro – Seu veículo pode entrar como parte do valor de entrada (mediante avaliação).
Lote – Já possui um lote? Ele pode ser utilizado para quitar a entrada (mediante avaliação).
Dinheiro – Utilize aquele valor guardado para garantir sua casa própria.

EXCLUSIVO CAIXA',
  'Setor: Alecrim, Primavera, Solar das Aguas, Triunfo',
  2,
  1,
  1,
  65,
  NULL,
  'active',
  NULL,
  '{}'::jsonb,
  NULL,
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  '4c0db189-7291-4b69-8d51-af750238730e',
  'Modelo 09 - Casa térrea nova - 3 Quartos',
  'Casa térrea nova, já pronta, com 85 m² de construção',
  '<p>Casa térrea nova, já pronta, com <strong>85 m² de construção</strong> em um amplo lote de <strong>10 x 30 m (300 m²)</strong>, localizada no <strong>Setor São José</strong>, próxima ao antigo Supermercado Abraão, em região residencial em plena expansão.</p><p>O projeto foi pensado para oferecer conforto e funcionalidade, com ambientes bem distribuídos e excelente aproveitamento do terreno.</p><p><strong>Composição do imóvel:</strong></p><ul><li><p>Sala ampla com quase 30 m², ideal para dois ambientes</p></li><li><p>Cozinha funcional, com boa área de bancada</p></li><li><p>02 quartos, sendo:</p><ul><li><p>01 suíte espaçosa</p></li><li><p>01 quarto social</p></li></ul></li><li><p>Banheiro social</p></li><li><p>Hall de circulação</p></li><li><p>Área permeável nos fundos, perfeita para futuro espaço gourmet, jardim ou lavanderia coberta</p></li></ul><p>O lote de 10 metros de frente oferece um ótimo recuo frontal, permitindo vagas de estacionamento descobertas e possibilidades futuras de ampliação, como garagem coberta ou varanda.</p><p><strong>Observação:</strong><br>O imóvel é <strong>entregue sem muro</strong>, permitindo que o comprador personalize a fachada e o fechamento do terreno de acordo com seu gosto e projeto.</p><p>Casa pronta para morar, em excelente localização, com terreno amplo e projeto versátil para quem deseja conforto hoje e espaço para crescer amanhã.</p>',
  'Setor: São José',
  3,
  2,
  1,
  85,
  'A partir de R$ 280.000',
  'active',
  NULL,
  '{}'::jsonb,
  NULL,
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  '6ab03c48-afdc-41d8-a329-ac40ad884a1c',
  '2 Quartos 2 Banheiros - 73 mts²',
  'Conforto, Modernidade e Inteligência Espacial',
  '<h2><strong>Conforto, Modernidade e Inteligência Espacial</strong></h2><p>Uma casa térrea planejada para quem não abre mão do design funcional e do aproveitamento inteligente de cada metro quadrado. Perfeita para morar ou investir.</p><h3>✨ <strong>Destaques do Imóvel:</strong></h3><ul><li><p><strong>Ala Social Integrada:</strong> Sala de estar e jantar amplas, conectadas de forma fluida para maior sensação de liberdade.</p></li><li><p><strong>Cozinha e Área de Serviço Funcionais:</strong> Cozinha linear moderna com acesso prático à lavanderia externa.</p></li><li><p><strong>Espaço Íntimo Confortável:</strong> 2 dormitórios bem distribuídos, sendo <strong>1 suíte master</strong> privativa e 1 quarto de solteiro versátil.</p></li><li><p><strong>Garagem:</strong> Vaga garantida e confortável para um veículo (SUV/Sedan).</p></li><li><p><strong>Tamanho do LOTE: </strong>10 x 30m</p></li><li><p><strong>Sem muro.</strong></p></li></ul><p></p><p><strong>Disponível em lotes de: 10 x30 m</strong></p><p>Para facilitar o acesso à casa própria, o projeto aceita diversas formas de composição de entrada:</p><p><strong>FGTS </strong>– Use seu saldo para reduzir ou até quitar o valor da entrada.</p><p><strong>Material de construção</strong> – Pode ser utilizado como parte da entrada.</p><p><strong>Boleto </strong>– Possibilidade de parcelar a entrada em até 6 vezes no boleto.</p><p><strong>Cartão de crédito </strong>– Pagamento facilitado em até 12 vezes na entrada.</p><p><strong>Moto ou carro </strong>– Seu veículo pode entrar como parte do valor de entrada (mediante avaliação).</p><p><strong>Lote – </strong>Já possui um lote? Ele pode ser utilizado para quitar a entrada (mediante avaliação).</p><p><strong>Dinheiro </strong>– Utilize aquele valor guardado para garantir sua casa própria.</p><p style="text-align: center;">EXCLUSIVO CAIXA</p>',
  'Solas das Aguas, Primavera',
  2,
  2,
  1,
  73,
  NULL,
  'active',
  'https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/main/main-1781726503384-fabdpf.jpg',
  '["https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781726509435-ef5u3t.jpg", "https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781726521628-fg4s8b.jpg", "https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781726527700-d9i6jt.jpg", "https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781726549745-qzg5np.png"]'::jsonb,
  'https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/floorplan/floorplan-1781726539528-k85hw2.png',
  NULL,
  NULL
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  'cfa7de1f-b5da-48d2-b14d-5e473c87ac71',
  'Modelo 05 – Revestimento Madeirado',
  'Casa com fachada inteira em madeira e visual rústico moderno.',
  'Hall de entrada que organiza o acesso à área social. Sala de TV integrada à cozinha americana, criando um espaço amplo e funcional para receber família e amigos. Circulação central que distribui os acessos aos 2 dormitórios, ao banheiro social e à lavanderia, garantindo privacidade e praticidade no dia a dia. Lavanderia independente, em local reservado, evitando interferência na área social. Todo o projeto foi pensado para garantir boa ventilação cruzada e iluminação natural em todos os cômodos, reduzindo o uso de luz artificial e proporcionando mais conforto térmico.

Ficha técnica do imóvel:

2 dormitórios bem dimensionados
1 banheiro social
Sala de TV integrada à cozinha americana
Lavanderia independente
Garagem para 2 carros em linha (Descoberta)
Circulação lateral, facilitando manutenção e futuras ampliações

Arquitetura contemporânea, com possibilidade de crescimento da casa conforme a família e as necessidades aumentarem

Disponível em lotes de:  5 x 30 m e 6 x 30 m

Para facilitar o acesso à casa própria, o projeto aceita diversas formas de composição de entrada:
FGTS – Use seu saldo para reduzir ou até quitar o valor da entrada.
Material de construção – Pode ser utilizado como parte da entrada.
Boleto – Possibilidade de parcelar a entrada em até 6 vezes no boleto.
Cartão de crédito – Pagamento facilitado em até 12 vezes na entrada.
Moto ou carro – Seu veículo pode entrar como parte do valor de entrada (mediante avaliação).
Lote – Já possui um lote? Ele pode ser utilizado para quitar a entrada (mediante avaliação).
Dinheiro – Utilize aquele valor guardado para garantir sua casa própria.

EXCLUSIVO CAIXA',
  'Setor: Alecrim, Primavera, Solar das Aguas, Triunfo',
  2,
  1,
  1,
  65,
  NULL,
  'active',
  NULL,
  '{}'::jsonb,
  NULL,
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  'e6a17b74-fbda-44ec-8305-835c3efc67dd',
  'Modelo 07 –  3 Quartos 2 Banheiros - 70 mts²',
  'Fachada em Textura ',
  '<p><strong>Ficha técnica do imóvel:</strong></p><p>3 dormitórios bem dimensionados, 1 banheiro social, 1 Quarto Suit,  Sala de TV integrada à cozinha americana, Lavanderia independente, Circulação lateral, facilitando manutenção e futuras ampliações.</p><p></p><p><strong>Disponível em lotes de: 10 x 30 m</strong><br></p><p>Para facilitar o acesso à casa própria, o projeto aceita diversas formas de composição de entrada:</p><p><strong>FGTS </strong>– Use seu saldo para reduzir ou até quitar o valor da entrada.</p><p><strong>Material de construção</strong> – Pode ser utilizado como parte da entrada.</p><p><strong>Boleto </strong>– Possibilidade de parcelar a entrada em até 6 vezes no boleto.</p><p><strong>Cartão de crédito </strong>– Pagamento facilitado em até 12 vezes na entrada.</p><p><strong>Moto ou carro </strong>– Seu veículo pode entrar como parte do valor de entrada (mediante avaliação).</p><p><strong>Lote – </strong>Já possui um lote? Ele pode ser utilizado para quitar a entrada (mediante avaliação).</p><p><strong>Dinheiro </strong>– Utilize aquele valor guardado para garantir sua casa própria.</p><p style="text-align: center;">EXCLUSIVO CAIXA</p>',
  'Setor: Primavera, União',
  3,
  2,
  1,
  70,
  'A partir de R$ 240.000,00',
  'active',
  'https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/main/main-1781691196947-wr6fqi.jpeg',
  '["https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781691203161-mjbjhp.jpeg", "https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781691574540-wm4w8z.png"]'::jsonb,
  'https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/floorplan/floorplan-1781691407453-qiy99x.png',
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  '5c156434-1c64-45b1-b501-34d4fe0dd54b',
  'Modelo 01 – Casa Contemporânea',
  'Casa moderna com acabamento premium em concreto e madeira.',
  'Casa térrea contemporânea com 2 dormitórios, projetada para aproveitar ao máximo um lote compacto, sem abrir mão de conforto e estética. Ideal para quem quer sair do aluguel e morar em uma casa moderna, bem distribuída e pronta para futuras ampliações.

Fachada moderna com concreto aparente e detalhes em madeira natural, valorizando linhas retas e grandes aberturas para entrada de luz. O projeto privilegia a integração dos ambientes sociais:

Hall de entrada que organiza o acesso à área social. Sala de TV integrada à cozinha americana, criando um espaço amplo e funcional para receber família e amigos. Circulação central que distribui os acessos aos 2 dormitórios, ao banheiro social e à lavanderia, garantindo privacidade e praticidade no dia a dia. Lavanderia independente, em local reservado, evitando interferência na área social. Todo o projeto foi pensado para garantir boa ventilação cruzada e iluminação natural em todos os cômodos, reduzindo o uso de luz artificial e proporcionando mais conforto térmico.

Ficha técnica do imóvel:

2 dormitórios bem dimensionados
1 banheiro social
Sala de TV integrada à cozinha americana
Lavanderia independente
Garagem para 2 carros em linha (Descoberta)
Circulação lateral, facilitando manutenção e futuras ampliações

Arquitetura contemporânea, com possibilidade de crescimento da casa conforme a família e as necessidades aumentarem

Disponível em lotes de:  5 x 30 m e 6 x 30 m

Para facilitar o acesso à casa própria, o projeto aceita diversas formas de composição de entrada:
FGTS – Use seu saldo para reduzir ou até quitar o valor da entrada.
Material de construção – Pode ser utilizado como parte da entrada.
Boleto – Possibilidade de parcelar a entrada em até 6 vezes no boleto.
Cartão de crédito – Pagamento facilitado em até 12 vezes na entrada.
Moto ou carro – Seu veículo pode entrar como parte do valor de entrada (mediante avaliação).
Lote – Já possui um lote? Ele pode ser utilizado para quitar a entrada (mediante avaliação).
Dinheiro – Utilize aquele valor guardado para garantir sua casa própria.

EXCLUSIVO CAIXA',
  'Setor: Alecrim, Primavera, Solar das Aguas, Triunfo',
  2,
  1,
  1,
  65,
  NULL,
  'active',
  NULL,
  '{}'::jsonb,
  NULL,
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url)
VALUES (
  '2c6aa5d4-2c6e-456a-ad17-4b0d5b5e7081',
  'Modelo 03 – Fachada 3D Azul',
  'Design diferenciado com revestimento 3D em azul petróleo.',
  '<p>destaca pela fachada com revestimento 3D em tom azul petróleo, ou madeirado, criando um visual único. A planta privilegia espaços amplos e funcionais, com dois dormitórios confortáveis, sala integrada à cozinha e varanda coberta que pode ser convertida em espaço gourmet.</p><p><strong>Ficha técnica do imóvel:</strong></p><p>2 dormitórios bem dimensionados, 1 banheiro social, Sala de TV integrada à cozinha americana, Lavanderia independente, Circulação lateral, facilitando manutenção e futuras ampliações.</p><p><strong>Disponível em lotes de: 12,5 x 10 m ou 10 x30 m</strong></p><p>Para facilitar o acesso à casa própria, o projeto aceita diversas formas de composição de entrada:</p><p><strong>FGTS </strong>– Use seu saldo para reduzir ou até quitar o valor da entrada.</p><p><strong>Material de construção</strong> – Pode ser utilizado como parte da entrada.</p><p><strong>Boleto </strong>– Possibilidade de parcelar a entrada em até 6 vezes no boleto.</p><p><strong>Cartão de crédito </strong>– Pagamento facilitado em até 12 vezes na entrada.</p><p><strong>Moto ou carro </strong>– Seu veículo pode entrar como parte do valor de entrada (mediante avaliação).</p><p><strong>Lote – </strong>Já possui um lote? Ele pode ser utilizado para quitar a entrada (mediante avaliação).</p><p><strong>Dinheiro </strong>– Utilize aquele valor guardado para garantir sua casa própria.</p><p style="text-align: center;">EXCLUSIVO CAIXA</p>',
  'Setor: Alecrim',
  2,
  1,
  1,
  65,
  NULL,
  'active',
  NULL,
  '["https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781733552721-2efbc6.jpg", "https://amhbvqzvibnkxdlgoise.supabase.co/storage/v1/object/public/property-images/gallery/gallery-1781733669759-d1qrih.jpg"]'::jsonb,
  NULL,
  'Simular Financiamento',
  'https://form.respondi.app/EkZfiMBp'
) ON CONFLICT (id) DO NOTHING;
