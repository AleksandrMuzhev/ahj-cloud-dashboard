class CloudDashboard {
    constructor() {
        this.apiUrl = window.location.hostname === 'localhost'
            ? 'http://localhost:3000'
            : 'https://ваш-сервер.onrender.com';
        this.instances = [];
        this.eventSource = null;
        this.init();
    }

    init() {
        this.loadInstances();
        this.connectSSE();
        this.bindEvents();
    }

    async loadInstances() {
        try {
            const response = await fetch(this.apiUrl);
            const data = await response.json();
            this.instances = data.data || [];
            this.renderInstances();
        } catch (error) {
            console.error('Error loading instances:', error);
        }
    }

    connectSSE() {
        this.eventSource = new EventSource(`${this.apiUrl}/sse`);

        // Подписываемся на отдельные события
        this.eventSource.addEventListener('message', (event) => {
            try {
                const data = JSON.parse(event.data);
                console.log('SSE event:', data);
                this.handleSSEEvent(data);
            } catch (e) {
                console.error('SSE parse error:', e);
            }
        });

        this.eventSource.addEventListener('received', (event) => {
            try {
                const data = JSON.parse(event.data);
                this.addWorklog({ info: 'received', ...data });
            } catch (e) {
                console.error('SSE parse error:', e);
            }
        });

        this.eventSource.addEventListener('created', (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleCreated(data);
            } catch (e) {
                console.error('SSE parse error:', e);
            }
        });

        this.eventSource.addEventListener('started', (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleStarted(data);
            } catch (e) {
                console.error('SSE parse error:', e);
            }
        });

        this.eventSource.addEventListener('stopped', (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleStopped(data);
            } catch (e) {
                console.error('SSE parse error:', e);
            }
        });

        this.eventSource.addEventListener('removed', (event) => {
            try {
                const data = JSON.parse(event.data);
                this.handleRemoved(data);
            } catch (e) {
                console.error('SSE parse error:', e);
            }
        });

        this.eventSource.onerror = (error) => {
            console.error('SSE error:', error);
            setTimeout(() => this.connectSSE(), 5000);
        };
    }

    handleSSEEvent(data) {
        this.addWorklog(data);

        if (data.id && data.state) {
            const instance = this.instances.find(i => i.id === data.id);
            if (instance) {
                instance.state = data.state;
                this.renderInstances();
            }
        }
    }

    handleCreated(data) {
        this.addWorklog({ info: 'created', id: data.id, timestamp: data.timestamp });
        // Ждём, пока инстанс появится в списке
        setTimeout(() => this.loadInstances(), 1000);
    }

    handleStarted(data) {
        this.addWorklog({ info: 'started', id: data.id, timestamp: data.timestamp });
        const instance = this.instances.find(i => i.id === data.id);
        if (instance) {
            instance.state = 'running';
            this.renderInstances();
        }
    }

    handleStopped(data) {
        this.addWorklog({ info: 'stopped', id: data.id, timestamp: data.timestamp });
        const instance = this.instances.find(i => i.id === data.id);
        if (instance) {
            instance.state = 'stopped';
            this.renderInstances();
        }
    }

    handleRemoved(data) {
        this.addWorklog({ info: 'removed', id: data.id, timestamp: data.timestamp });
        this.instances = this.instances.filter(i => i.id !== data.id);
        this.renderInstances();
    }

    addWorklog(data) {
        const container = document.getElementById('worklog-list');
        const item = document.createElement('div');
        item.className = 'worklog-item';

        const time = data.timestamp
            ? new Date(data.timestamp).toLocaleTimeString()
            : new Date().toLocaleTimeString();

        const eventType = data.info || 'unknown';
        const eventText = data.info || 'Unknown event';

        item.innerHTML = `
            <span class="event ${eventType.toLowerCase()}">${eventText}</span>
            <span class="time">${time}</span>
        `;

        container.prepend(item);

        while (container.children.length > 100) {
            container.removeChild(container.lastChild);
        }
    }

    bindEvents() {
        document.getElementById('create-instance-btn').addEventListener('click', () => {
            this.createInstance();
        });
    }

    async createInstance() {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            const result = await response.json();
            console.log('Create result:', result);
            this.addWorklog({
                info: 'create command sent',
                timestamp: Date.now()
            });
        } catch (error) {
            console.error('Error creating instance:', error);
        }
    }

    async changeState(id, action) {
        const ws = new WebSocket(this.apiUrl.replace('http', 'ws'));
        ws.onopen = () => {
            ws.send(JSON.stringify({ id }));
            this.addWorklog({
                info: `${action} command sent for ${id.substring(0, 8)}...`,
                timestamp: Date.now()
            });
        };
        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
        ws.onclose = () => {
            setTimeout(() => this.loadInstances(), 1000);
        };
    }

    async deleteInstance(id) {
        try {
            const response = await fetch(`${this.apiUrl}/${id}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                this.addWorklog({
                    info: `delete command sent for ${id.substring(0, 8)}...`,
                    timestamp: Date.now()
                });
                this.instances = this.instances.filter(i => i.id !== id);
                this.renderInstances();
            }
        } catch (error) {
            console.error('Error deleting instance:', error);
        }
    }

    renderInstances() {
        const container = document.getElementById('instances-list');

        if (this.instances.length === 0) {
            container.innerHTML = '<div class="loading">Нет инстансов</div>';
            return;
        }

        container.innerHTML = '';

        this.instances.forEach(instance => {
            const item = document.createElement('div');
            item.className = 'instance-item';

            const isRunning = instance.state === 'running';

            item.innerHTML = `
                <div>
                    <div class="instance-id">${instance.id.substring(0, 8)}...</div>
                    <span class="instance-status ${isRunning ? 'running' : 'stopped'}">
                        ${isRunning ? '▶ Running' : '⏹ Stopped'}
                    </span>
                </div>
                <div class="instance-actions">
                    ${isRunning
                    ? `<button class="btn btn-warning" data-action="stop" data-id="${instance.id}">⏹ Stop</button>`
                    : `<button class="btn btn-success" data-action="start" data-id="${instance.id}">▶ Start</button>`
                }
                    <button class="btn btn-danger" data-action="delete" data-id="${instance.id}">✕</button>
                </div>
            `;

            container.appendChild(item);
        });

        container.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                const id = btn.dataset.id;

                if (action === 'delete') {
                    this.deleteInstance(id);
                } else {
                    this.changeState(id, action);
                }
            });
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new CloudDashboard();
});