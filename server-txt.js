const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Fichiers de données
const USERS_FILE = path.join(__dirname, 'users.txt');
const POSTS_FILE = path.join(__dirname, 'posts.txt');

// Middleware
app.use(cors());
app.use(express.json());

// Fonction pour lire les utilisateurs depuis le fichier
function readUsers() {
    try {
        if (!fs.existsSync(USERS_FILE)) {
            return [];
        }
        const data = fs.readFileSync(USERS_FILE, 'utf8');
        if (!data.trim()) return [];
        
        return data.trim().split('\n').map(line => {
            const [id, name, email] = line.split('|');
            return { id: parseInt(id), name, email };
        });
    } catch (error) {
        console.error('Erreur lecture users:', error);
        return [];
    }
}

// Fonction pour sauvegarder les utilisateurs
function saveUsers(users) {
    try {
        const data = users.map(u => `${u.id}|${u.name}|${u.email}`).join('\n');
        fs.writeFileSync(USERS_FILE, data, 'utf8');
        return true;
    } catch (error) {
        console.error('Erreur sauvegarde users:', error);
        return false;
    }
}

// Fonction pour lire les posts
function readPosts() {
    try {
        if (!fs.existsSync(POSTS_FILE)) {
            return [];
        }
        const data = fs.readFileSync(POSTS_FILE, 'utf8');
        if (!data.trim()) return [];
        
        return data.trim().split('\n').map(line => {
            const [id, title, content, userId] = line.split('|');
            return { id: parseInt(id), title, content, userId: parseInt(userId) };
        });
    } catch (error) {
        console.error('Erreur lecture posts:', error);
        return [];
    }
}

// Fonction pour sauvegarder les posts
function savePosts(posts) {
    try {
        const data = posts.map(p => `${p.id}|${p.title}|${p.content}|${p.userId}`).join('\n');
        fs.writeFileSync(POSTS_FILE, data, 'utf8');
        return true;
    } catch (error) {
        console.error('Erreur sauvegarde posts:', error);
        return false;
    }
}

// Charger les données au démarrage
let users = readUsers();
let posts = readPosts();

// Si pas de données, initialiser avec des exemples
if (users.length === 0) {
    users = [
        { id: 1, name: 'John Doe', email: 'john@example.com' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com' }
    ];
    saveUsers(users);
}

if (posts.length === 0) {
    posts = [
        { id: 1, title: 'First Post', content: 'Hello World', userId: 1 },
        { id: 2, title: 'Second Post', content: 'REST API Example', userId: 2 }
    ];
    savePosts(posts);
}

// ===== USERS ENDPOINTS =====

app.get('/api/users', (req, res) => {
    users = readUsers();
    res.json(users);
});

app.get('/api/users/:id', (req, res) => {
    users = readUsers();
    const id = parseInt(req.params.id);
    const user = users.find(u => u.id === id);
   
    if (user) {
        res.json(user);
    } else {
        res.status(404).json({ error: 'User not found' });
    }
});

app.post('/api/users', (req, res) => {
    users = readUsers();
    const newUser = {
        id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
        name: req.body.name,
        email: req.body.email
    };
   
    users.push(newUser);
    if (saveUsers(users)) {
        res.status(201).json(newUser);
    } else {
        res.status(500).json({ error: 'Erreur de sauvegarde' });
    }
});

app.put('/api/users/:id', (req, res) => {
    users = readUsers();
    const id = parseInt(req.params.id);
    const index = users.findIndex(u => u.id === id);
   
    if (index !== -1) {
        users[index] = { ...users[index], ...req.body };
        if (saveUsers(users)) {
            res.json(users[index]);
        } else {
            res.status(500).json({ error: 'Erreur de sauvegarde' });
        }
    } else {
        res.status(404).json({ error: 'User not found' });
    }
});

app.delete('/api/users/:id', (req, res) => {
    users = readUsers();
    const id = parseInt(req.params.id);
    const index = users.findIndex(u => u.id === id);
    
    if (index !== -1) {
        const deletedUser = users.splice(index, 1)[0];
        if (saveUsers(users)) {
            res.json({ message: 'User deleted', user: deletedUser });
        } else {
            res.status(500).json({ error: 'Erreur de sauvegarde' });
        }
    } else {
        res.status(404).json({ error: 'User not found' });
    }
});

// ===== POSTS ENDPOINTS =====

app.get('/api/posts', (req, res) => {
    posts = readPosts();
    res.json(posts);
});

app.get('/api/users/:userId/posts', (req, res) => {
    posts = readPosts();
    const userId = parseInt(req.params.userId);
    const userPosts = posts.filter(p => p.userId === userId);
    res.json(userPosts);
});

app.post('/api/posts', (req, res) => {
    posts = readPosts();
    const newPost = {
        id: posts.length > 0 ? Math.max(...posts.map(p => p.id)) + 1 : 1,
        title: req.body.title,
        content: req.body.content,
        userId: req.body.userId
    };
   
    posts.push(newPost);
    if (savePosts(posts)) {
        res.status(201).json(newPost);
    } else {
        res.status(500).json({ error: 'Erreur de sauvegarde' });
    }
});

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        storage: 'Fichiers TXT'
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
    console.log('Stockage: Fichiers TXT');
    console.log(`Users: ${users.length} | Posts: ${posts.length}`);
});