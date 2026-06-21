const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Configura a conexão com o banco usando dados que o Docker vai fornecer
const db = mysql.createPool({
  host: 'db',               // Nome do serviço do banco no docker-compose
  user: 'api_user',         // Usuário exato configurado no banco
  password: 'userpassword', // Senha exata configurada no banco
  database: 'api_db',       // Nome exato do banco de dados
  port: 3306,               // Porta interna padrão do contêiner MySQL
  waitForConnections: true,
  connectionLimit: 10
});

// Cria a tabela de usuários automaticamente se ela não existir no banco
db.query(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE
  )
`, (err) => { 
    if (err) console.error("Erro ao criar tabela no MySQL:", err); 
    else console.log("Tabela 'usuarios' pronta para uso.");
});

// Rota GET: Lista os usuários salvos
app.get('/api/users', (req, res) => {
  db.query('SELECT * FROM usuarios', (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// Rota POST: Cadastra um novo usuário (Status HTTP 201 Created)
app.post('/api/users', (req, res) => {
  const { nome, email } = req.body;
  
  if (!nome || !email) {
    return res.status(400).json({ error: "Nome e e-mail são obrigatórios." });
  }

  db.query('INSERT INTO usuarios (nome, email) VALUES (?, ?)', [nome, email], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ id: result.insertId, nome, email });
  });
});

// ==========================================
// NOVAS ROTAS EXIGIDAS: PUT E DELETE
// ==========================================

// Rota PUT: Atualiza um usuário existente pelo ID no banco
app.put('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const { nome, email } = req.body;

  if (!nome || !email) {
    return res.status(400).json({ error: "Nome e e-mail são obrigatórios para atualizar." });
  }

  db.query(
    'UPDATE usuarios SET nome = ?, email = ? WHERE id = ?',
    [nome, email, id],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      
      // Verifica se o usuário existia no MySQL
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Usuário não encontrado." });
      }

      res.json({ message: "Usuário atualizado com sucesso!", id, nome, email });
    }
  );
});

// Rota DELETE: Remove permanentemente um usuário pelo ID
app.delete('/api/users/:id', (req, res) => {
  const { id } = req.params;

  db.query('DELETE FROM usuarios WHERE id = ?', [id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });

    // Verifica se o ID realmente existia antes de remover
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    res.json({ message: "Usuário deletado com sucesso!" });
  });
});

app.listen(3000, () => console.log('API executando com sucesso na porta 3000'));
