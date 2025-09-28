const BACKEND_API_URL = "http://localhost:8080/api/run-test";

function log(message, type = 'info') {
    const logArea = document.getElementById('log-area');
    const p = document.createElement('p');
    p.innerHTML = `[${new Date().toLocaleTimeString()}] ${message}`;

    if (type === 'error') {
        p.classList.add('text-red-400');
    } else if (type === 'success') {
        p.classList.add('text-yellow-400');
    } else {
        p.classList.add('text-gray-400');
    }

    logArea.prepend(p);
    if (logArea.children.length > 50) {
        logArea.lastElementChild.remove();
    }
}

function clearLogs() {
    document.getElementById('log-area').innerHTML = '<p class="text-gray-400">Logs cleared.</p>';
}

function toggleJsonInput() {
    const method = document.getElementById('request-method').value;
    const container = document.getElementById('json-data-container');
    if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function updateMetrics(results) {
    document.getElementById('loading-indicator').classList.add('hidden');
    document.getElementById('results-display').classList.remove('opacity-50');

    const totalRequests = results.totalRequests || 0;
    const totalSuccess = results.totalSuccess || 0;
    const totalFailure = results.totalFailure || 0;
    const statusCodes = results.statusCodes || {};

    document.getElementById('metric-total-time').textContent = `${(results.totalTime || 0).toFixed(2)}s`;
    document.getElementById('metric-avg-time').textContent = `${(results.avgResponseTime || 0).toFixed(2)}ms`;
    document.getElementById('metric-tps').textContent = `${(results.tps || 0).toFixed(2)}/s`;
    document.getElementById('metric-total-requests').textContent = `${totalRequests}`;

    const successRate = totalRequests > 0 ? ((totalSuccess / totalRequests) * 100).toFixed(2) : '0.00';
    const failureRate = totalRequests > 0 ? ((totalFailure / totalRequests) * 100).toFixed(2) : '0.00';

    document.getElementById('metric-success-rate').textContent = `${successRate}% (${totalSuccess})`;
    document.getElementById('metric-failure-rate').textContent = `${failureRate}% (${totalFailure})`;

    log("--- TEST RESULTS RECEIVED FROM BACKEND ---", 'success');
    log(`Average Response Time: <b>${(results.avgResponseTime || 0).toFixed(2)}ms</b>`, 'success');
    log(`TPS (Requests/Second): <b>${(results.tps || 0).toFixed(2)}/s</b>`, 'success');

    const sortedCodes = Object.keys(statusCodes).sort();
    let statusLogMessage = '<b>Status Code Distribution:</b><br>';

    sortedCodes.forEach(code => {
        const count = statusCodes[code];
        const percentage = totalRequests > 0 ? ((count / totalRequests) * 100).toFixed(2) : '0.00';

        let colorClass = 'text-green-400';
        if (code.startsWith('4')) {
            colorClass = 'text-yellow-400';
        } else if (code.startsWith('5')) {
            colorClass = 'text-red-400';
        }

        statusLogMessage += `<span class="${colorClass}">[${code}]</span>: ${count} (${percentage}%) &nbsp; `;
    });

    log(statusLogMessage, 'info');
    log(`Failed Requests: ${totalFailure} (${failureRate}%)`, totalFailure > 0 ? 'error' : 'info');
}

async function sendTestToBackend() {
    const targetUrl = document.getElementById('target-url').value;
    const concurrency = parseInt(document.getElementById('concurrency').value, 10);
    const totalRequests = parseInt(document.getElementById('total-requests').value, 10);
    const method = document.getElementById('request-method').value;
    const jsonDataElement = document.getElementById('json-data');
    const jsonErrorElement = document.getElementById('json-error');

    let payloadData = "";
    jsonErrorElement.classList.add('hidden');

    if (!targetUrl || concurrency < 1 || totalRequests < 1) {
        log("Please fill in all fields correctly.", 'error');
        return;
    }

    if (method === 'POST' || method === 'PUT' || method === 'DELETE') {
        try {
            const rawJson = jsonDataElement.value.trim();
            if (rawJson) {
                payloadData = rawJson;
                JSON.parse(rawJson);
            }
        } catch (e) {
            jsonErrorElement.classList.remove('hidden');
            log("Error: Invalid JSON payload format entered.", 'error');
            return;
        }
    }

    const payload = {
        targetUrl: targetUrl,
        method: method,
        concurrency: concurrency,
        totalRequests: totalRequests,
        runByUserId: window.userId || 'anonymous',
        jsonData: payloadData
    };

    const startBtn = document.getElementById('start-test-btn');
    const btnText = document.getElementById('btn-text');
    startBtn.disabled = true;
    btnText.textContent = 'Running Test...';

    document.getElementById('loading-indicator').classList.remove('hidden');
    document.getElementById('results-display').classList.add('opacity-50');
    document.getElementById('log-area').innerHTML = '<p class="text-gray-400">Test initiated...</p>';
    log(`Sending test request to backend: ${BACKEND_API_URL}`, 'info');
    log(`Test URL: ${targetUrl}, Method: ${method}, Concurrency: ${concurrency}`, 'info');
    if (payloadData) {
        log(`Sending JSON Data: ${payloadData.substring(0, 50)}...`, 'info');
    }

    try {
        const response = await fetch(BACKEND_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const status = response.status;
            let errorDetails = `Status Code: ${status}.`;

            try {
                const errorText = await response.text();
                if (errorText) {
                    errorDetails += ` Backend Response: ${errorText.substring(0, 150)}...`;
                }
            } catch (e) {
                errorDetails += " Could not read backend response text.";
            }

            log(`ERROR! Response from backend test API (${BACKEND_API_URL}): <b>${status}</b>`, 'error');
            log(`Details: ${errorDetails}`, 'error');

            updateMetrics({totalRequests: totalRequests, totalSuccess: 0, totalFailure: totalRequests, totalTime: 0, avgResponseTime: 0, tps: 0});
            return;
        }

        const results = await response.json();
        updateMetrics(results);

    } catch (error) {
        log(`Network Error! Could not connect to Go server. Make sure the server is running. Error: ${error.message}`, 'error');
        updateMetrics({totalRequests: 0, totalSuccess: 0, totalFailure: 0, totalTime: 0, avgResponseTime: 0, tps: 0});
    } finally {
        startBtn.disabled = false;
        btnText.textContent = 'Start Load Test';
        document.getElementById('loading-indicator').classList.add('hidden');
        document.getElementById('results-display').classList.remove('opacity-50');
    }
}

window.onload = () => {
    updateMetrics({
        totalRequests: 0, totalSuccess: 0, totalFailure: 0, totalTime: 0, avgResponseTime: 0, tps: 0
    });
    toggleJsonInput();
};