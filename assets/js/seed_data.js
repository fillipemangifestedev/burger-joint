// ─── MENU INICIAL (usado pelo botão "Importar menu inicial" do painel admin) ──────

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