// const socket = io()

// const clientTotal = document.getElementById('client-total')
// const messageContainer = document.getElementById('message-container')
// const nameInput = document.getElementById('name-input')
// const messageForm = document.getElementById('message-form')
// const messageInput = document.getElementById('message-input')   

// socket.on('total-client', (data) => {
//     clientTotal.innerText = `Total client : ${data}`
// })

// messageForm.addEventListener('submit', (e) => {
//     e.preventDefault()
//     sendMessage()
// })

// function sendMessage() {
//     if (messageInput.value === '') return
//     console.log(messageInput.value)
//     const data={
//         name: nameInput.value,
//         message: messageInput.value,
//         dateTime: new Date()
//     }
//     socket.emit('message', data)
//     addMessageToUI(true, data)
//     messageInput.value = ''
// }




// function addMessageToUI(isOwnMessage, data) {
//     claerFeedback()
//     const element = `
//     <li class="${isOwnMessage ? "message-right" : "message-left"}">
//                 <p class="message">
//                     ${data.message}
//                     <span>${data.name}  ${moment(data.dateTime).fromNow()  } </span>
//                 </p>
//     </li>
//     `
//     messageContainer.innerHTML += element;
// }

// socket.on('chat-message', (data) => {
//     // console.log(data);
//      addMessageToUI(false, data)
//      scrollToBottom()
//  })

//  function scrollToBottom() {
//     messageContainer.scrollTop = (0,messageContainer.scrollHeight)
// }

// messageInput.addEventListener('keypress', () => {
//     socket.emit('feedback', {
//         feedback: `${nameInput.value} is typing a message...`
//     })  
// })

// messageInput.addEventListener('focus', (e) => {
//     socket.emit('feedback', {
//         feedback: `${nameInput.value} is typing a message...`   
//     })
// }) 
// messageInput.addEventListener('blur', (e) => {
//     socket.emit('feedback', {
//         feedback: '' , 
//     })
// })  

// socket.on('feedback', (data) => {
//     claerFeedback()
//     const element = `
//     <li class="message-feedback">
//                 <p class="feedback" id="feedback">
//                     ${data.feedback}
//                 </p>
                
//     </li>

//     `
//     messageContainer.innerHTML += element;
// })

// function claerFeedback() {
//     document.querySelectorAll('li.message-feedback').forEach(element => {
//     element.parentNode.removeChild(element)
//     })
// }

const socket = io();

const clientTotal = document.getElementById('client-total');
const messageContainer = document.getElementById('message-container');
const nameInput = document.getElementById('name-input');
const messageForm = document.getElementById('message-form');
const messageInput = document.getElementById('message-input');

socket.on('total-client', (data) => {
    clientTotal.innerText = `Total clients: ${data}`;
});

messageForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage();
});

function sendMessage() {
    if (messageInput.value.trim() === '') return;
    
    const data = {
        name: nameInput.value || 'Anonymous',
        message: messageInput.value,
        dateTime: new Date()
    };

    socket.emit('message', data);
    addMessageToUI(true, data);
    messageInput.value = '';
}

function addMessageToUI(isOwnMessage, data) {
    clearFeedback();
    const element = `
        <li class="${isOwnMessage ? "message-right" : "message-left"}">
            <p class="message">
                ${data.message}
                <span>${data.name} • ${moment(data.dateTime).fromNow()}</span>
            </p>
        </li>
    `;
    messageContainer.insertAdjacentHTML('beforeend', element);
    scrollToBottom();
}

socket.on('chat-message', (data) => {
    addMessageToUI(false, data);
});

function scrollToBottom() {
    messageContainer.scrollTop = messageContainer.scrollHeight;
}

// Typing feedback events
messageInput.addEventListener('keypress', () => {
    socket.emit('feedback', { feedback: `${nameInput.value} is typing...` });
});

messageInput.addEventListener('focus', () => {
    socket.emit('feedback', { feedback: `${nameInput.value} is typing...` });
});

messageInput.addEventListener('blur', () => {
    socket.emit('feedback', { feedback: '' });
});

socket.on('feedback', (data) => {
    clearFeedback();
    if (data.feedback) {
        const element = `<li class="message-feedback"><p class="feedback">${data.feedback}</p></li>`;
        messageContainer.insertAdjacentHTML('beforeend', element);
    }
});

function clearFeedback() {
    document.querySelectorAll('.message-feedback').forEach(element => element.remove());
}
