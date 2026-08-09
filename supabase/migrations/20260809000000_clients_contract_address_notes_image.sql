/*
# Clientes: Contrato, Endereço, Notas e Imagem

O formulário de "Novo/Editar Cliente" do dashboard legado (public/app/index.html)
sempre teve campos de Morada, Contrato de manutenção, Notas e Imagem da instalação —
mas nunca os persistia no backend: `createClient()` só gravava em `localStorage`
(`APP.clients` + `saveData()`), nunca chamava `POST/PUT /api/clients`. Por isso estes
campos nunca tiveram coluna correspondente na tabela `clients`.

Ao migrar o módulo de Clientes para React, passou a usar-se os endpoints reais
(POST/PUT/DELETE /api/clients), o que exige que estes 4 campos passem a ter suporte
real na base de dados.

1. Schema changes
   - `clients.address`      — morada da instalação/sede.
   - `clients.contract`     — nível de contrato de manutenção. Mantém as mesmas 4
     opções já usadas no <select> do formulário legado ('Sem contrato', 'Básico',
     'Standard', 'Premium'), com 'Sem contrato' como valor por omissão.
   - `clients.notes`        — notas livres.
   - `clients.image_url`    — imagem da instalação (URL; o upload/hospedagem da
     imagem em si é responsabilidade da camada de upload, ainda não migrada —
     esta coluna só guarda a referência).

Aditivo (ADD COLUMN IF NOT EXISTS) e idempotente — seguro de repetir e não quebra
dados existentes. Não remove nem renomeia nenhuma coluna existente.
*/

ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS contract text NOT NULL DEFAULT 'Sem contrato',
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE clients DROP CONSTRAINT IF EXISTS clients_contract_check;
ALTER TABLE clients ADD CONSTRAINT clients_contract_check
  CHECK (contract IN ('Sem contrato', 'Básico', 'Standard', 'Premium'));
