import type {
  Exercise,
  ExerciseSummary,
  Feedback,
} from "../../../packages/contracts/src/index.js";

type ExerciseFixture = Omit<Exercise, "lineCount" | "source"> & {
  feedback: Omit<Feedback, "mode" | "notice">;
};

const fixtures: ExerciseFixture[] = [
  {
    id: "order-total",
    title: "Um pedido, muitas condições",
    description:
      "Encontre nomes melhores, elimine números mágicos e simplifique o cálculo de um pedido.",
    focus: "clean-code",
    difficulty: "Iniciante",
    filename: "pedido.ts",
    context:
      "Uma loja calcula o total de pedidos com desconto para clientes VIP e frete por região. A função funciona, mas cada nova regra fica mais difícil de entender. Reorganize o código preservando o resultado.",
    requirements: [
      "Some preço × quantidade de todos os itens.",
      "Clientes VIP recebem 10% de desconto sobre o subtotal.",
      "Após o desconto, pedidos a partir de R$ 200 têm frete grátis.",
      "Abaixo desse valor, o frete é R$ 15 no Nordeste e R$ 25 nas demais regiões.",
      "Retorne o total como número, inclusive para um pedido sem itens.",
    ],
    examples: [
      { input: 'calc([{ p: 100, q: 2 }], true, "NE")', output: "195" },
      { input: 'calc([{ p: 250, q: 1 }], false, "SE")', output: "250" },
      { input: 'calc([], false, "NE")', output: "15" },
    ],
    initialCode: `type Item = { p: number; q: number };

export function calc(a: Item[], v: boolean, r: string) {
  let t = 0;
  for (let i = 0; i < a.length; i++) {
    t = t + a[i].p * a[i].q;
  }

  if (v === true) {
    t = t - t * 0.1;
  }

  if (t >= 200) {
    return t;
  } else {
    if (r === "NE") {
      return t + 15;
    } else {
      return t + 25;
    }
  }
}
`,
    feedback: {
      summary:
        "Use estes critérios para revisar a clareza do cálculo do pedido.",
      checkpoints: [
        {
          title: "Nomes que explicam a intenção",
          description:
            "Compare nomes como a, v e t com itens, clienteVip e subtotal. O leitor deve entender a regra sem decifrar abreviações.",
        },
        {
          title: "Regras explícitas",
          description:
            "Dê nomes ao percentual de desconto, ao limite de frete grátis e às tarifas. Extraia funções quando isso ajudar a explicar uma regra.",
        },
        {
          title: "Comportamento preservado",
          description:
            "Confira especialmente o desconto antes do cálculo do frete, o limite exato de R$ 200 e a lista vazia. Estes casos não foram executados pela aplicação.",
        },
      ],
      nextStep:
        "Leia a função em voz alta e verifique se os nomes contam a sequência: subtotal, desconto e frete.",
    },
  },
  {
    id: "invoice-responsibilities",
    title: "A classe que faz tudo",
    description:
      "Separe cálculo, formatação e notificação em uma rotina de emissão de faturas.",
    focus: "srp",
    difficulty: "Intermediário",
    filename: "fatura.ts",
    context:
      "A classe Faturador calcula valores, monta uma mensagem e simula uma notificação com console.log. Mudanças na regra de preço ou no texto da mensagem atingem a mesma classe. Separe essas responsabilidades sem adicionar integrações externas.",
    requirements: [
      "Calcule o subtotal a partir do preço e da quantidade de cada item.",
      "Aplique 5% de desconto quando o subtotal for maior ou igual a R$ 1.000.",
      "Retorne a mensagem no formato Fatura de NOME: R$ VALOR, com duas casas decimais e ponto decimal.",
      "A emissão deve notificar uma única vez; use uma implementação em memória ou console.",
      "Permita testar o cálculo sem disparar a notificação.",
    ],
    examples: [
      {
        input: 'emitir("Ana", [{ preco: 500, quantidade: 2 }])',
        output: '"Fatura de Ana: R$ 950.00" + uma notificação',
      },
      {
        input: 'emitir("Bia", [])',
        output: '"Fatura de Bia: R$ 0.00" + uma notificação',
      },
    ],
    initialCode: `type Item = { preco: number; quantidade: number };

export class Faturador {
  emitir(cliente: string, itens: Item[]): string {
    let total = 0;
    for (const item of itens) {
      total += item.preco * item.quantidade;
    }

    if (total >= 1000) {
      total *= 0.95;
    }

    const mensagem =
      "Fatura de " + cliente + ": R$ " + total.toFixed(2);

    console.log(mensagem);
    return mensagem;
  }
}
`,
    feedback: {
      summary: "Verifique se cada parte tem um motivo claro para mudar.",
      checkpoints: [
        {
          title: "Cálculo independente",
          description:
            "O cálculo deve poder ser chamado e testado sem formatar texto ou notificar alguém.",
        },
        {
          title: "Responsabilidades com limites claros",
          description:
            "Preço, apresentação da fatura e entrega da notificação mudam por razões diferentes. Separe onde houver uma fronteira útil, sem criar uma classe para cada linha.",
        },
        {
          title: "Efeitos controlados",
          description:
            "Confira se a notificação acontece exatamente uma vez e se o resultado monetário e a mensagem continuam atendendo ao contrato.",
        },
      ],
      nextStep:
        "Imagine trocar a notificação por uma lista em memória. Quantas partes do cálculo precisariam mudar?",
    },
  },
  {
    id: "shipping-strategies",
    title: "Mais uma modalidade de frete",
    description:
      "Prepare um cálculo de entrega para receber novas modalidades sem ampliar os condicionais.",
    focus: "ocp",
    difficulty: "Intermediário",
    filename: "frete.ts",
    context:
      "Cada modalidade de entrega está codificada dentro da mesma função. O próximo parceiro logístico exigirá outra alteração nela. Crie um ponto de extensão para cadastrar novas modalidades sem editar o cálculo central.",
    requirements: [
      "Entrega padrão custa R$ 10 + R$ 2 por quilo.",
      "Entrega expressa custa R$ 25 + R$ 4 por quilo.",
      "Retirada custa zero, independentemente do peso.",
      "Modalidades desconhecidas devem lançar um erro com a mensagem Modalidade inválida.",
      "Uma modalidade nova deve ser adicionada por registro ou composição, sem alterar o cálculo central.",
    ],
    examples: [
      { input: 'calcularFrete("padrao", 3)', output: "16" },
      { input: 'calcularFrete("expresso", 3)', output: "37" },
      { input: 'calcularFrete("retirada", 3)', output: "0" },
    ],
    initialCode: `export function calcularFrete(
  modalidade: string,
  peso: number,
): number {
  if (modalidade === "padrao") {
    return 10 + peso * 2;
  }

  if (modalidade === "expresso") {
    return 25 + peso * 4;
  }

  if (modalidade === "retirada") {
    return 0;
  }

  throw new Error("Modalidade inválida");
}
`,
    feedback: {
      summary:
        "O ponto principal é conseguir estender as opções sem editar a regra central.",
      checkpoints: [
        {
          title: "Um ponto real de extensão",
          description:
            "Uma tabela de funções, um registro de estratégias ou composição podem resolver o problema. Herança não é obrigatória.",
        },
        {
          title: "Extensão demonstrável",
          description:
            "Experimente cadastrar uma modalidade econômica separadamente. O cálculo central deve continuar intacto.",
        },
        {
          title: "Contrato estável",
          description:
            "Confira as três modalidades originais e o erro para modalidades desconhecidas. A extensão não deve alterar esses resultados.",
        },
      ],
      nextStep:
        "Adicione uma modalidade econômica em código separado para demonstrar que a extensão funciona.",
    },
  },
  {
    id: "notification-dependency",
    title: "Notificar sem se prender ao console",
    description:
      "Desacople a confirmação de um pedido do mecanismo usado para enviar a mensagem.",
    focus: "dip",
    difficulty: "Intermediário",
    filename: "confirmacao.ts",
    context:
      "O serviço de pedidos cria seu próprio notificador. Isso mistura a regra de confirmação com a escolha da infraestrutura. Introduza um contrato pequeno e receba a dependência de fora, sem implementar e-mail ou serviços reais.",
    requirements: [
      "Confirme apenas pedidos cujo valor seja maior que zero.",
      "Para valor zero ou negativo, lance um erro com a mensagem Pedido inválido e não notifique.",
      "Para pedidos válidos, envie exatamente uma mensagem Pedido ID confirmado para o destinatário informado.",
      "Retorne { id, confirmado: true } após notificar.",
      "Permita usar um notificador em memória sem modificar a regra de confirmação.",
    ],
    examples: [
      {
        input: 'confirmar("P-10", 120, "ana@example.com")',
        output: '{ id: "P-10", confirmado: true } + uma notificação',
      },
      {
        input: 'confirmar("P-11", 0, "ana@example.com")',
        output: "Erro: Pedido inválido; nenhuma notificação",
      },
    ],
    initialCode: `class NotificadorConsole {
  enviar(destinatario: string, mensagem: string): void {
    console.log(destinatario + ": " + mensagem);
  }
}

export class ServicoPedidos {
  private notificador = new NotificadorConsole();

  confirmar(id: string, valor: number, destinatario: string) {
    if (valor <= 0) {
      throw new Error("Pedido inválido");
    }

    this.notificador.enviar(
      destinatario,
      "Pedido " + id + " confirmado",
    );

    return { id, confirmado: true };
  }
}
`,
    feedback: {
      summary:
        "Observe quem escolhe o notificador e de que contrato a regra depende.",
      checkpoints: [
        {
          title: "Dependência recebida de fora",
          description:
            "O serviço deve receber seu notificador, por exemplo pelo construtor, em vez de instanciar a implementação concreta.",
        },
        {
          title: "Contrato mínimo",
          description:
            "Um contrato com enviar(destinatario, mensagem) é suficiente. Evite expor detalhes do console ou de um futuro provedor de e-mail.",
        },
        {
          title: "Teste sem infraestrutura",
          description:
            "Um notificador em memória deve permitir inspecionar a mensagem. Pedidos inválidos não devem gerar notificações.",
        },
      ],
      nextStep:
        "Substitua o console por um objeto que guarda mensagens em um array, sem editar ServicoPedidos.",
    },
  },
];

export function listExercises(): ExerciseSummary[] {
  return fixtures.map(
    ({
      initialCode,
      context,
      requirements,
      examples,
      feedback,
      ...summary
    }) => ({
      ...summary,
      source: "fixture",
      lineCount: initialCode.trimEnd().split("\n").length,
    }),
  );
}

export function findExercise(id: string): Exercise | undefined {
  const fixture = fixtures.find((item) => item.id === id);
  if (!fixture) return undefined;
  const { feedback, ...exercise } = fixture;
  return {
    ...exercise,
    source: "fixture",
    lineCount: exercise.initialCode.trimEnd().split("\n").length,
  };
}

export function getFixtureFeedback(id: string): Feedback {
  const fixture = fixtures.find((item) => item.id === id);
  if (!fixture) throw new Error("Exercício não encontrado");
  return {
    ...fixture.feedback,
    mode: "fixture",
    notice:
      "Este feedback é um exemplo fixo do exercício. Seu código não foi analisado por IA nem executado.",
  };
}
