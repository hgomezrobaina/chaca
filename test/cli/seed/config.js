const { chaca } = require("../../../dist/index.js");

const AUTHOR_SCHEMA = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.uuid()),
  name: ({ modules }) => modules.person.fullName(),
  score: ({ modules }) => modules.distribution.normal(),
});

const BOOK_SCHEMA = chaca.schema({
  id: chaca.key(({ modules }) => modules.id.nanoid()),
  title: ({ modules }) => modules.lorem.words(),
  author: chaca.ref("Author.id"),
});

module.exports = chaca.dataset([
  { name: "Author", schema: AUTHOR_SCHEMA, documents: 5 },
  { name: "Book", schema: BOOK_SCHEMA, documents: 8 },
]);
