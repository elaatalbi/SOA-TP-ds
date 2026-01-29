const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const xml2js = require('xml2js');

const app = express();
const PORT = 3001;

// Fichiers de données
const USERS_FILE = path.join(__dirname, 'users.xml');
const POSTS_FILE = path.join(__dirname, 'posts.xml');

// Parsers XML
const parser = new xml2js.Parser();
const builder = new xml2js.Builder();

// Middleware
app.use(cors());
app.use(express.json());

// Fonction pour lire les utilisateurs depuis XML
async function readUsers() {
    try {
        if (!fs.existsSync(USERS_FILE)) {
            return [];
        }
        const xmlData = fs.readFileSync(USERS_FILE, 'utf8');
        const result = await parser.parseStringPromise(xmlData);
        
        if (!result.users || !result.users.user) {
            return [];
        }
        
        return result.users.user.map(u => ({
            id: parseInt(u.id[0]),
            name: u.name[0],
            email: u.email[0]
        }));
    } catch (error) {
        console.error('Erreur lecture users XML:', error);
        return [];
    }
}

// Fonction pour sauvegarder les utilisateurs en XML
function saveUsers(users) {
    try {
        const obj = {
            users: {
                user: users.map(u => ({
                    id: u.id,
                    name: u.name,
                    email: u.email
                }))
            }
        };
        const xml = builder.buildObject(obj);
        fs.writeFileSync(USERS_FILE, xml, 'utf8');
        return true;
    } catch (error) {
        console.error('Erreur sauvegarde users XML:', error);
        return false;
    }
}

// Fonction pour lire les posts depuis XML
async function readPosts() {
    try {
        if (!fs.existsSync(POSTS_FILE)) {
            return [];
        }
        const xmlData = fs.readFileSync(POSTS_FILE, 'utf8');
        const result = await parser.parseStringPromise(xmlData);
        
        if (!result.posts || !result.posts.post) {
            return [];
        }
        
        return result.posts.post.map(p => ({
            id: parseInt(p.id[0]),
            title: p.title[0],
            content: p.content[0],
            userId: parseInt(p.userId[0])
        }));
    } catch (error) {
        console.error('Erreur lecture posts XML:', error);
        return [];
    }
}

// Fonction pour sauvegarder les posts en XML
function savePosts(posts) {
    try {
        const obj = {
            posts: {
                post: posts.map(p => ({
                    id: p.id,
                    title: p.title,
                    content: p.content,
                    userId: p.userId
                }))
            }
        };
        const xml = builder.buildObject(obj);
        fs.writeFileSync(POSTS_FILE, xml, 'utf8');
        return true;
    } catch (error) {
        console.error('Erreur sauvegarde posts XML:', error);
        return false;
    }
}

// Initialiser les données
let users = [];
let posts = [];

async function initData() {
    users = await readUsers();
    posts = await readPosts();
    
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
}

// ===== USERS ENDPOINTS =====

app.get('/api/users', async (req, res) => {
    users = await readUsers();
    res.json(users);
});

app.get('/api/users/:id', async (req, res) => {
    users = await readUsers();
    const id = parseInt(req.params.id);
    const user = users.find(u => u.id === id);
   
    if (user) {
        res.json(user);
    } else {
        res.status(404).json({ error: 'User not found' });
    }
});

app.post('/api/users', async (req, res) => {
    users = await readUsers();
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

app.put('/api/users/:id', async (req, res) => {
    users = await readUsers();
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

app.delete('/api/users/:id', async (req, res) => {
    users = await readUsers();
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

app.get('/api/posts', async (req, res) => {
    posts = await readPosts();
    res.json(posts);
});

app.get('/api/users/:userId/posts', async (req, res) => {
    posts = await readPosts();
    const userId = parseInt(req.params.userId);
    const userPosts = posts.filter(p => p.userId === userId);
    res.json(userPosts);
});

app.post('/api/posts', async (req, res) => {
    posts = await readPosts();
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
        storage: 'Fichiers XML'
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

initData().then(() => {
    app.listen(PORT, () => {
        console.log(`Serveur démarré sur http://localhost:${PORT}`);
        console.log('Stockage: Fichiers XML');
        console.log(`Users: ${users.length} | Posts: ${posts.length}`);
    });
});