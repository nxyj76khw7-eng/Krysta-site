/* ==============================================
   ВАЖНО: ИМПОРТЫ FIREBASE
   Мы используем CDN, поэтому ничего устанавливать не нужно.
   ============================================== */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

/* ==============================================
   НАСТРОЙКИ (ВСТАВЬ СВОИ ДАННЫЕ НИЖЕ!)
   Скопируй const firebaseConfig из консоли Firebase
   ============================================== */
const firebaseConfig = {
  apiKey: "AIzaSyDlu5_GlhpbjJW6pYcSRMSl8h3ZYolebtA",
  authDomain: "project-6365429806061052639.firebaseapp.com",
  projectId: "project-6365429806061052639",
  storageBucket: "project-6365429806061052639.firebasestorage.app",
  messagingSenderId: "806998312711",
  appId: "1:806998312711:web:95b3bb91a132b49620a7a2"
};

/* ==============================================
   ИНИЦИАЛИЗАЦИЯ
   ============================================== */
let app, db, auth;

try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    console.log("Firebase подключен успешно!");
} catch (error) {
    console.error("Ошибка подключения Firebase. Ты вставил конфиг?", error);
    alert("Ошибка: Не настроен firebaseConfig в script.js");
}

/* ==============================================
   ЛОГИКА ПРИЛОЖЕНИЯ
   ============================================== */
const ui = {
    // Навигация
    init: function() {
        this.bindEvents();
        this.checkAuth();
        this.loadListings(); // Загружаем сразу
    },

    bindEvents: function() {
        // Переключение страниц
        document.querySelectorAll('[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                // Если кликнули внутри span (магическая кнопка)
                const target = e.target.closest('[data-page]');
                const pageId = target.getAttribute('data-page');
                this.showPage(pageId);
                
                // Закрыть моб меню если открыто
                document.getElementById('main-nav').classList.remove('active');
            });
        });

        // Бургер меню
        document.getElementById('burger-btn').addEventListener('click', () => {
            document.getElementById('main-nav').classList.toggle('active');
        });

        // Форма входа
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        
        // Форма регистрации
        document.getElementById('reg-form').addEventListener('submit', (e) => this.handleRegister(e));

        // Переключение Вход/Регистрация
        document.getElementById('btn-toggle-auth').addEventListener('click', () => {
            const isLogin = document.getElementById('login-form').classList.contains('hidden');
            this.toggleAuthView(!isLogin);
        });

        // Выход
        document.getElementById('btn-logout').addEventListener('click', () => {
            signOut(auth).then(() => {
                alert("Вы вышли из системы");
                this.showPage('home');
            });
        });

        // Добавление объявления
        document.getElementById('form-add').addEventListener('submit', (e) => this.handleAddListing(e));

        // Фильтры
        document.getElementById('btn-apply-filters').addEventListener('click', () => this.loadListings());
    },

    showPage: function(pageId) {
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active', 'hidden'));
        document.querySelectorAll('.page').forEach(p => {
            if (p.id !== pageId) p.classList.add('hidden');
        });
        document.getElementById(pageId).classList.add('active');
        window.scrollTo(0, 0);
    },

    /* --- АВТОРИЗАЦИЯ --- */
    checkAuth: function() {
        onAuthStateChanged(auth, (user) => {
            const guestNav = document.getElementById('guest-nav');
            const userNav = document.getElementById('user-nav');
            const userEmail = document.getElementById('user-email');

            if (user) {
                guestNav.style.display = 'none';
                userNav.style.display = 'flex';
                userEmail.textContent = user.email.split('@')[0]; // Показываем имя до @
            } else {
                guestNav.style.display = 'block';
                userNav.style.display = 'none';
            }
        });
    },

    toggleAuthView: function(showLogin) {
        const loginForm = document.getElementById('login-form');
        const regForm = document.getElementById('reg-form');
        const title = document.getElementById('auth-title');
        const switchBtn = document.getElementById('btn-toggle-auth');
        const switchText = document.getElementById('auth-switch-text');

        if (showLogin) {
            loginForm.classList.remove('hidden');
            regForm.classList.add('hidden');
            title.textContent = "Вход";
            switchText.textContent = "Нет аккаунта?";
            switchBtn.textContent = "Создать аккаунт";
        } else {
            loginForm.classList.add('hidden');
            regForm.classList.remove('hidden');
            title.textContent = "Регистрация";
            switchText.textContent = "Уже есть аккаунт?";
            switchBtn.textContent = "Войти";
        }
    },

    handleRegister: async function(e) {
        e.preventDefault();
        const email = document.getElementById('reg-email').value;
        const pass = document.getElementById('reg-pass').value;

        try {
            await createUserWithEmailAndPassword(auth, email, pass);
            alert("Аккаунт создан! Теперь вы можете добавить объявление.");
            this.showPage('home');
        } catch (error) {
            alert("Ошибка: " + error.message);
        }
    },

    handleLogin: async function(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-pass').value;

        try {
            await signInWithEmailAndPassword(auth, email, pass);
            this.showPage('home');
        } catch (error) {
            alert("Ошибка входа: " + error.message);
        }
    },

    /* --- БАЗА ДАННЫХ (ОБЪЯВЛЕНИЯ) --- */
    handleAddListing: async function(e) {
        e.preventDefault();
        
        // Проверка авторизации
        if (!auth.currentUser) {
            alert("Сначала войдите в аккаунт!");
            this.showPage('auth');
            return;
        }

        const newListing = {
            title: document.getElementById('l-title').value,
            type: document.getElementById('l-type').value,
            price: Number(document.getElementById('l-price').value),
            area: Number(document.getElementById('l-area').value),
            address: document.getElementById('l-address').value,
            img: document.getElementById('l-img').value,
            desc: document.getElementById('l-desc').value,
            author: auth.currentUser.email,
            createdAt: Date.now() // Для сортировки
        };

        try {
            // Добавляем в коллекцию "listings"
            await addDoc(collection(db, "listings"), newListing);
            alert("Объявление успешно добавлено в общую базу!");
            e.target.reset();
            this.showPage('listings');
            this.loadListings(); // Обновить список
        } catch (error) {
            console.error("Error adding doc: ", error);
            alert("Ошибка при сохранении: " + error.message);
        }
    },

    loadListings: async function() {
        const container = document.getElementById('listings-container');
        const loader = document.getElementById('loader');
        
        container.innerHTML = '';
        loader.classList.remove('hidden');

        try {
            // Запрос к базе
            const q = query(collection(db, "listings"), orderBy("createdAt", "desc"));
            const querySnapshot = await getDocs(q);
            
            let html = '';
            
            // Фильтры (на клиенте для простоты)
            const typeFilter = document.getElementById('f-type').value;
            const priceFilter = document.getElementById('f-price').value;

            querySnapshot.forEach((doc) => {
                const item = doc.data();
                
                // Применяем фильтры
                if (typeFilter !== 'all' && item.type !== typeFilter) return;
                if (priceFilter && item.price > Number(priceFilter)) return;

                html += `
                <div class="card">
                    <div class="card-img-wrap">
                        <span class="card-badge ${item.type}">
                            ${item.type === 'rent' ? 'Аренда' : 'Продажа'}
                        </span>
                        <img src="${item.img}" class="card-img" alt="${item.title}" onerror="this.src='https://via.placeholder.com/400x300?text=Нет+фото'">
                    </div>
                    <div class="card-body">
                        <div class="card-price">$${item.price.toLocaleString()}</div>
                        <div class="card-title">${item.title}</div>
                        <div class="card-meta">
                            <span><i class="fas fa-expand"></i> ${item.area} м²</span>
                            <span><i class="fas fa-map-marker-alt"></i> ${item.address}</span>
                        </div>
                        <p style="font-size:0.8rem; color:#888;">Автор: ${item.author ? item.author.split('@')[0] : 'Агент'}</p>
                    </div>
                </div>`;
            });

            if (html === '') {
                container.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">Объявлений пока нет.</p>';
            } else {
                container.innerHTML = html;
            }

        } catch (error) {
            console.error("Ошибка загрузки: ", error);
            container.innerHTML = '<p style="color:red; text-align:center;">Ошибка загрузки данных. Проверьте консоль.</p>';
        } finally {
            loader.classList.add('hidden');
        }
    }
};

// Запуск при загрузке страницы
document.addEventListener('DOMContentLoaded', () => ui.init());