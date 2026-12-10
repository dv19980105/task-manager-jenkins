const express = require('express');

const app = express();

app.use(express.json());
app.use(express.static('public'));

let tasks = [];

app.get('/health', (req, res) => {
    res.json({ status: 'healthy' });
});

app.get('/api/tasks', (req, res) => {
    res.json(tasks);
});

app.post('/api/tasks', (req, res) => {
    const name = req.body.name;

    if (!name || !name.trim()) {
        return res.status(400).json({
            message: 'Task name is required'
        });
    }

    const task = {
        id: Date.now(),
        name: name.trim(),
        completed: false
    };

    tasks.push(task);
    res.status(201).json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
    tasks = tasks.filter(
        task => task.id !== Number(req.params.id)
    );

    res.json({ message: 'Task deleted' });
});

if (require.main === module) {
    app.listen(3000, () => {
        console.log('Server running on port 3000');
    });
}

module.exports = app;