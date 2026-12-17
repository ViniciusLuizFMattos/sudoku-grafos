# Sudoku por coloração de grafos

Atividade 4 — Sudoku e Teoria dos Grafos. Aluno: Vinicius Luiz Ferreira de Mattos.

**Acesse:** https://viniciusluizfmattos.github.io/sudoku-grafos/

O tabuleiro 9×9 é modelado como um grafo de 81 vértices e 810 arestas (células da mesma linha, coluna ou bloco são vizinhas) e resolvido por coloração com 9 cores, usando DSATUR com retrocesso.

## Funcionalidades

- Escolha de 17 a 81 pistas e geração aleatória de tabuleiros com solução garantida
- Resolução por coloração de grafos, com tempo de execução, tentativas e retrocessos
- Pistas e cores encontradas mostradas de forma diferente
- Animação da coloração passo a passo
- Desenho do grafo (grade ou círculo) com as arestas de cada vértice
- Verificação de unicidade da solução
- Resolução manual com marcação de conflitos
- Comparação entre DSATUR, ordem fixa e coloração gulosa

## Arquivos

- `index.html` — estrutura da página
- `estilo.css` — aparência
- `sudoku.js` — grafo, algoritmos de coloração, geração, validação e interface

JavaScript puro, sem bibliotecas. Para rodar localmente, basta abrir o `index.html` no navegador.
