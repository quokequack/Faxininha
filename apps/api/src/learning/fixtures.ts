import type { ReferenceSolution } from "../../../../packages/contracts/src/index.js";

interface Material {
  hints: string[];
  code: string;
  explanation: ReferenceSolution["explanation"];
}
const materials: Record<string, Material> = {
  "order-total": {
    hints: [
      "O que representam a, v, r e t? Comece por nomes que expliquem as regras sem alterar os resultados.",
      "Identifique as etapas: subtotal, desconto VIP e frete. Dê nomes aos percentuais e aos limites antes de extrair funções.",
      "Extraia o cálculo do frete recebendo o subtotal já descontado. Preserve o limite inclusivo de R$ 200 e os campos p e q dos itens.",
    ],
    code: `type Item = { p: number; q: number };
const DESCONTO_VIP = 0.1;
const LIMITE_FRETE_GRATIS = 200;

function calcularSubtotal(itens: Item[]): number {
  return itens.reduce((total, item) => total + item.p * item.q, 0);
}

function calcularFrete(valorComDesconto: number, regiao: string): number {
  if (valorComDesconto >= LIMITE_FRETE_GRATIS) return 0;
  return regiao === "NE" ? 15 : 25;
}

export function calc(itens: Item[], clienteVip: boolean, regiao: string): number {
  const subtotal = calcularSubtotal(itens);
  // Preserve a ordem das operações do cálculo original.
  const valorComDesconto = clienteVip ? subtotal - subtotal * DESCONTO_VIP : subtotal;
  return valorComDesconto + calcularFrete(valorComDesconto, regiao);
}
`,
    explanation: [
      {
        title: "Nomes para as regras",
        description:
          "As variáveis descrevem o que representam. As constantes nomeiam o desconto e o limite; os campos p e q foram preservados para manter o formato de entrada.",
      },
      {
        title: "Etapas pequenas",
        description:
          "Subtotal e frete são calculados por funções com uma intenção clara, sem introduzir classes que este problema não exige.",
      },
      {
        title: "Desconto antes do frete",
        description:
          "O frete usa o valor já descontado, e o limite continua inclusivo. A subtração do desconto preserva a ordem das operações do original.",
      },
    ],
  },
  "invoice-responsibilities": {
    hints: [
      "Que mudanças podem atingir essa classe? Pense separadamente no preço, no texto da fatura e na forma de notificar.",
      "Extraia uma função de cálculo que não notifique e uma função que formate o valor. A emissão pode apenas coordenar essas partes.",
      "Receba uma função de notificação no construtor, com console.log como padrão. Assim o cálculo pode ser testado sem disparar efeitos.",
    ],
    code: `type Item = { preco: number; quantidade: number };
type Notificar = (mensagem: string) => void;

// O cálculo não depende de formatação nem de notificação.
export function calcularTotal(itens: Item[]): number {
  const subtotal = itens.reduce((total, item) => total + item.preco * item.quantidade, 0);
  return subtotal >= 1000 ? subtotal * 0.95 : subtotal;
}

function formatarFatura(cliente: string, total: number): string {
  return "Fatura de " + cliente + ": R$ " + total.toFixed(2);
}

export class Faturador {
  private notificar: Notificar;
  constructor(notificar: Notificar = (mensagem) => console.log(mensagem)) {
    this.notificar = notificar;
  }

  emitir(cliente: string, itens: Item[]): string {
    const mensagem = formatarFatura(cliente, calcularTotal(itens));
    // A coordenação é o único lugar que dispara a notificação.
    this.notificar(mensagem);
    return mensagem;
  }
}
`,
    explanation: [
      {
        title: "Cálculo isolado",
        description:
          "calcularTotal recebe itens e retorna um número. Pode ser exercitado sem construir o emissor nem notificar.",
      },
      {
        title: "Formatação explícita",
        description:
          "formatarFatura concentra o formato da mensagem, mantendo duas casas decimais e ponto decimal.",
      },
      {
        title: "Emissão como coordenação",
        description:
          "Faturador organiza a operação e notifica uma única vez. O construtor aceita uma função em memória e mantém o console como comportamento padrão.",
      },
    ],
  },
  "shipping-strategies": {
    hints: [
      "Onde seria necessário editar a função para adicionar uma modalidade? Procure um lugar para variar essa regra sem alterar o cálculo central.",
      "Uma coleção de funções pode representar as modalidades. Cada função recebe o peso e calcula sua própria tarifa.",
      "Use um Map de estratégias, consulte pelo nome e lance o mesmo erro quando a chave não existir. Registre uma modalidade nova fora da função central.",
    ],
    code: `type EstrategiaFrete = (peso: number) => number;

export const modalidades = new Map<string, EstrategiaFrete>([
  ["padrao", (peso) => 10 + peso * 2],
  ["expresso", (peso) => 25 + peso * 4],
  ["retirada", () => 0],
]);

export function calcularFrete(modalidade: string, peso: number): number {
  const estrategia = modalidades.get(modalidade);
  if (!estrategia) throw new Error("Modalidade inválida");
  return estrategia(peso);
}

// Uma extensão é registrada fora do cálculo central:
// modalidades.set("economico", (peso) => 7 + peso);
`,
    explanation: [
      {
        title: "Variações como funções",
        description:
          "Cada modalidade contém sua tarifa. Isso evita que a função central cresça a cada parceiro novo.",
      },
      {
        title: "Extensão por registro",
        description:
          "modalidades.set permite cadastrar uma estratégia sem editar calcularFrete. Para este problema, uma hierarquia de classes não é necessária.",
      },
      {
        title: "Contrato preservado",
        description:
          "A função mantém nome, parâmetros, resultados e mensagem de erro. O Map evita confundir chaves desconhecidas com propriedades herdadas de um objeto.",
      },
    ],
  },
  "notification-dependency": {
    hints: [
      "Quem escolhe NotificadorConsole? Pense em como testar a regra de confirmação usando um notificador que apenas guarda mensagens.",
      "Defina um contrato pequeno com enviar(destinatario, mensagem). A regra de pedido precisa desse comportamento, não dos detalhes do console.",
      "Receba o notificador pelo construtor e deixe a escolha da implementação no código que monta a aplicação. Mantenha a validação antes da notificação.",
    ],
    code: `export interface Notificador {
  enviar(destinatario: string, mensagem: string): void;
}

export class NotificadorConsole implements Notificador {
  enviar(destinatario: string, mensagem: string): void {
    console.log(destinatario + ": " + mensagem);
  }
}

export class ServicoPedidos {
  private notificador: Notificador;
  // Quem monta a aplicação escolhe a implementação.
  constructor(notificador: Notificador) {
    this.notificador = notificador;
  }

  confirmar(id: string, valor: number, destinatario: string) {
    if (valor <= 0) throw new Error("Pedido inválido");
    this.notificador.enviar(destinatario, "Pedido " + id + " confirmado");
    return { id, confirmado: true };
  }
}
// Uso: new ServicoPedidos(new NotificadorConsole());
`,
    explanation: [
      {
        title: "Contrato mínimo",
        description:
          "Notificador descreve apenas o comportamento de que a confirmação precisa. A regra deixa de conhecer a classe concreta.",
      },
      {
        title: "Dependência recebida",
        description:
          "O construtor recebe o notificador. A montagem muda para new ServicoPedidos(notificador), permitindo usar console ou memória sem editar a confirmação.",
      },
      {
        title: "Efeito após a validação",
        description:
          "Pedidos inválidos falham antes de notificar. O método mantém seus parâmetros, a mensagem de confirmação e o retorno dos pedidos válidos.",
      },
    ],
  },
};

export function fixtureMaterial(id: string): Material | undefined {
  return materials[id];
}
