# SGHSS - Sistema de Gestão Hospitalar e de Serviços de Saúde (VidaPlus)

Protótipo front-end do Projeto Multidisciplinar (UNINTER), ênfase Front-end.
Todos os dados são fictícios e ficam apenas no navegador (localStorage).

**Site publicado:** https://paulofcr.github.io/sghss-frontend/

## Perfis e telas

| Perfil | Telas disponíveis |
|---|---|
| Paciente | Dashboard, Meu histórico, Agenda (agendar e cancelar), Telemedicina |
| Profissional de saúde | Dashboard, Pacientes, Agenda, Telemedicina (prontuário e receita), Internações |
| Administrador | Dashboard, Pacientes, Agenda, Internações, Administração (relatório e auditoria) |

## Tecnologias

HTML5, CSS3 (responsivo, mobile first até 768 px) e JavaScript puro. Publicação via GitHub Pages.

## Acessibilidade (WCAG 2.1)

Link "Ir para o conteúdo", menu navegável por teclado, foco visível, tabelas com `caption` e `scope`, avisos com `aria-live`, contraste mínimo AA e respeito a `prefers-reduced-motion`.

## Como executar

Baixe os arquivos e abra o `index.html` no navegador. Não há dependências.

## Limitações

Sem back-end, banco de dados ou autenticação real. A videochamada é uma simulação visual.

## Testes

O script `tests/teste_e2e.py` executa os testes ponta a ponta (Playwright) sobre os perfis, a agenda, a telemedicina, a acessibilidade básica, a responsividade e o tratamento de HTML digitado.

```
pip install playwright
playwright install chromium
python tests/teste_e2e.py https://paulofcr.github.io/sghss-frontend/
```
