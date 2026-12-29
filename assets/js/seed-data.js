// ─── MENU INICIAL (usado pelo botão "Importar menu inicial" do painel admin) ──────
// Preço em CENTAVOS (inteiro) para nunca haver erro de arredondamento em somas.
// Imagem relativa à RAIZ do site; o menu.js resolve o caminho.

export const categorias = [
    { id: "classicos", nome: "Clássicos", ordem: 1 },
    { id: "organicos", nome: "Orgânicos", ordem: 2 },
    { id: "vegetarianos", nome: "Vegetarianos", ordem: 3 },
    { id: "veganos", nome: "Veganos", ordem: 4 },
    { id: "combos", nome: "Combos", ordem: 5 },
    { id: "bebidas", nome: "Bebidas", ordem: 6 },
    { id: "sobremesas", nome: "Sobremesas", ordem: 7 },
];

export const produtos = [
    {
        id: "smoky-rings", nome: "Smoky Rings", precoCentavos: 4290, categorias: ["classicos"], ordem: 1, destaque: true,
        imagem: "assets/img/burguer/normal/BBQ_burger_with_fries_8e6aea2c.jpg",
        descricao: "Pão brioche, hambúrguer de carne bovina, cheddar, anéis de cebola empanados e molho barbecue. Acompanha batata frita temperada."
    },
    {
        id: "grain-house", nome: "Grain House", precoCentavos: 3690, categorias: ["classicos"], ordem: 2, destaque: false,
        imagem: "assets/img/burguer/normal/Beef_burger_on_whole_grain_a4bc2b55.jpg",
        descricao: "Pão integral com aveia e sementes, hambúrguer de carne bovina grelhado, tomate vermelho e amarelo, alface e molho da casa."
    },
    {
        id: "classic-cheese", nome: "Classic Cheese", precoCentavos: 3490, categorias: ["classicos"], ordem: 3, destaque: false,
        imagem: "assets/img/burguer/normal/Cheeseburger_cut_in_half_with_ba9fade0.jpg",
        descricao: "Pão brioche com gergelim, hambúrguer de carne bovina, cheddar derretido, alface, tomate e picles. Acompanha batata frita ondulada e ketchup."
    },
    {
        id: "crispy-heat", nome: "Crispy Heat", precoCentavos: 3890, categorias: ["classicos"], ordem: 4, destaque: false,
        imagem: "assets/img/burguer/normal/Spicy_fried_chicken_burger_eating_2a7c8333.jpg",
        descricao: "Pão brioche, frango empanado crocante com glaze agridoce picante, coleslaw, picles e cebolinha."
    },
    {
        id: "triple-stack", nome: "Triple Stack", precoCentavos: 5490, categorias: ["classicos"], ordem: 5, destaque: true,
        imagem: "assets/img/burguer/normal/Cheeseburger_with_bacon_and_fries_130d1c3f.jpg",
        descricao: "Pão brioche com gergelim, 3 hambúrgueres de carne bovina, queijo derretido, bacon crocante e cebola caramelizada. Acompanha batata frita."
    },
];

// ─── CONTEÚDO INICIAL DA PÁGINA INICIAL (botão "Importar conteúdo atual do site") ──
// São as imagens e os textos que já estavam fixos no index.html. Nomes de arquivo com
// caracteres especiais (como "…") não passam nas regras do banco: renomeie o arquivo e
// envie pelo painel.
export const slidesIniciais = [
    "Burger_combo_and_fries_sharing_0bc780fe.png",
    "Burger_combo_with_fries_a68c8264.png",
    "Burger_combo_with_fries_and_15d6bdff.png",
    "Burger_combo_with_fries_and_c549151c.png",
    "Three_different_burgers_side_by_ffacf52c.png"
].map((nome) => `assets/img/burguer/combos/${nome}`);

export const destaquesIniciais = [
    {
        titulo: "Smoky Rings", produtoId: "smoky-rings",
        descricao: "Burger suculento coberto com cheddar derretido, anéis de cebola crocantes e molho barbecue.",
        imagem: "assets/img/burguer/normal/BBQ_burger_with_fries_7bd544e1.jpg"
    },
    {
        titulo: "Triple Stack", produtoId: "triple-stack",
        descricao: "Três camadas de carne, três de queijo e bacon crocante. É o maior da casa e vem com batata.",
        imagem: "assets/img/burguer/normal/Cheeseburger_with_bacon_and_fries_130d1c3f.jpg"
    }
];

export const carrosselInicial = ["“o melhor hambúrguer que eu já comi”"];

// Textos que já estavam fixos no index.html (usados para preencher o formulário da aba Página inicial).
export const textosIniciais = {
    abertura: "A LANCHONETE DE HAMBÚRGUER ORGÂNICO FAVORITA DE NOVA YORK",
    ctaTitulo: ["o hambúrguer", "acima de", "todos os", "hambúrgueres"],
    ctaTexto: "Lorem ipsum dolor, sit amet consectetur adipisicing elit. Nam, cupiditate voluptatum aliquam ab consectetur eum delectus corporis in maxime quis velit explicabo iste dolor deserunt, sint dolorum tenetur. Nostrum, omnis!",
    pedidoTitulo: "peça online ou venha nos visitar hoje"
};