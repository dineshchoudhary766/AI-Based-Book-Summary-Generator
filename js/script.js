// IMPORTANT: Make sure to import the GoogleGenerativeAI class
import { GoogleGenerativeAI } from "https://esm.run/@google/generative-ai";

// --- ⚠️ YOUR API KEY IS ADDED HERE ⚠️ ---
// IMPORTANT: Do not share this file publicly with your API key in it.
const apiKey = "put your own API ";
// ------------------------------------

const bookTitleInput = document.getElementById('bookTitle');
const pdfFileInput = document.getElementById('pdfFile');
const fileNameDisplay = document.getElementById('fileName');
const summarizeBtn = document.getElementById('summarizeBtn');
const summaryDiv = document.getElementById('summary');
const summaryText = document.getElementById('summaryText');
const loadingDiv = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');

const voiceSelect = document.getElementById('voiceSelect');
const rateInput = document.getElementById('rate');
const pitchInput = document.getElementById('pitch');
const rateLabel = document.getElementById('rate-label');
const pitchLabel = document.getElementById('pitch-label');

let voices = [];

function populateVoiceList() {
    voices = speechSynthesis.getVoices();
    voiceSelect.innerHTML = '';
    voices.forEach((voice, i) => {
        const option = document.createElement('option');
        option.textContent = `${voice.name} (${voice.lang})`;
        if (voice.default) {
            option.textContent += ' -- DEFAULT';
        }
        option.setAttribute('data-lang', voice.lang);
        option.setAttribute('data-name', voice.name);
        voiceSelect.appendChild(option);
    });
}

populateVoiceList();
if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = populateVoiceList;
}

// Update slider labels
rateInput.addEventListener('input', () => rateLabel.textContent = rateInput.value);
pitchInput.addEventListener('input', () => pitchLabel.textContent = pitchInput.value);

// Display the name of the uploaded file
pdfFileInput.addEventListener('change', () => {
    if (pdfFileInput.files.length > 0) {
        fileNameDisplay.textContent = pdfFileInput.files[0].name;
    } else {
        fileNameDisplay.textContent = '';
    }
});

// Helper function to convert a file to a base64 string
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const base64String = reader.result.split(',')[1];
            resolve(base64String);
        };
        reader.onerror = error => reject(error);
    });
}

summarizeBtn.addEventListener('click', async () => {
    const bookTitle = bookTitleInput.value;
    const pdfFile = pdfFileInput.files[0];

    errorMessage.classList.add('hidden');
    errorMessage.textContent = '';
    summaryDiv.classList.add('hidden');

    if (!bookTitle && !pdfFile) {
        errorMessage.textContent = 'Please enter a book title or upload a PDF.';
        errorMessage.classList.remove('hidden');
        return;
    }

    loadingDiv.classList.remove('hidden');
    summarizeBtn.disabled = true;
    summarizeBtn.classList.add('opacity-50', 'cursor-not-allowed');

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

        let promptParts = [];

        if (pdfFile) {
            const base64String = await fileToBase64(pdfFile);
            promptParts = [
                { text: "Provide a concise summary of this document." },
                { inlineData: { mimeType: 'application/pdf', data: base64String } }
            ];
        } else {
            promptParts = [{ text: `Provide a concise summary of the book "${bookTitle}".` }];
        }

        const result = await model.generateContent({ contents: [{ parts: promptParts }] });
        const response = await result.response;
        const summary = response.text();

        summaryText.textContent = summary;
        summaryDiv.classList.remove('hidden');

        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(summary);

        // Apply voice settings
        const selectedVoiceName = voiceSelect.selectedOptions[0].getAttribute('data-name');
        utterance.voice = voices.find(voice => voice.name === selectedVoiceName);
        utterance.rate = rateInput.value;
        utterance.pitch = pitchInput.value;

        speechSynthesis.speak(utterance);

    } catch (error) {
        console.error('Error:', error);
        errorMessage.textContent = 'Sorry, I could not generate a summary. Please check your API key and input.';
        errorMessage.classList.remove('hidden');
    } finally {
        loadingDiv.classList.add('hidden');
        summarizeBtn.disabled = false;
        summarizeBtn.classList.remove('opacity-50', 'cursor-not-allowed');
    }
});