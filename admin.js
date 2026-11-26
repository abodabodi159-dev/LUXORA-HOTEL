
const SUPABASE_URL = "https://vsepxnxjwmzlwblahccn.supabase.co";
const SUPABASE_KEY = "sb_publishable_gQIshtVU31vVeWrZKrC_Bg_IelGFSIL";

const loginPanel = document.getElementById("loginPanel");
const dashboard = document.getElementById("dashboard");
const message = document.getElementById("message");
const bookingsList = document.getElementById("bookingsList");
const loginButton = document.getElementById("loginButton");

let db;

function showMessage(text) {
    message.textContent = text;
}

function showLogin() {
    loginPanel.classList.remove("hidden");
    dashboard.classList.add("hidden");
}

function showDashboard() {
    loginPanel.classList.add("hidden");
    dashboard.classList.remove("hidden");
}

function initializeAdmin() {
    // التأكد من تحميل مكتبة Supabase
    if (!window.supabase || !window.supabase.createClient) {
        showMessage("مكتبة Supabase لم يتم تحميلها. تحقق من اتصال الإنترنت.");
        return;
    }

    db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );

    // ربط زر تسجيل الدخول
    loginButton.addEventListener("click", login);

    // ربط زر تحديث الحجوزات
    document.getElementById("refreshButton")
        .addEventListener("click", loadBookings);

    // ربط زر تسجيل الخروج
    document.getElementById("logoutButton")
        .addEventListener("click", logout);

    checkAdmin();
}
// ربط زر إضافة غرفة
document.getElementById("addRoomButton")
    .addEventListener("click", addRoom);
async function login() {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        showMessage("أدخل البريد الإلكتروني وكلمة المرور.");
        return;
    }

    loginButton.disabled = true;
    showMessage("جارٍ تسجيل الدخول...");

    try {
        const { error } = await db.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            showMessage("تعذر تسجيل الدخول: " + error.message);
            return;
        }

        await checkAdmin();

    } catch (error) {
        console.error(error);
        showMessage("حدث خطأ أثناء الاتصال: " + error.message);

    } finally {
        loginButton.disabled = false;
    }
}

async function checkAdmin() {
    try {
        const { data: sessionData, error: sessionError } =
            await db.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!sessionData.session) {
            showLogin();
            return;
        }

        const userId = sessionData.session.user.id;

        const { data: admin, error } = await db
            .from("hotel_admins")
            .select("user_id")
            .eq("user_id", userId)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!admin) {
            await db.auth.signOut();
            showLogin();
            showMessage("هذا الحساب ليس لديه صلاحية الإدارة.");
            return;
        }

        showDashboard();
        await loadBookings();
await loadRooms();
    } catch (error) {
        console.error(error);
        showLogin();
        showMessage("خطأ في التحقق من المدير: " + error.message);
    }
}

async function loadBookings() {
    bookingsList.textContent = "جارٍ تحميل الحجوزات...";

    try {
        const { data, error } = await db
            .from("bookings")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        bookingsList.replaceChildren();

        if (!data || data.length === 0) {
            bookingsList.textContent = "لا توجد حجوزات حتى الآن.";
            return;
        }

        data.forEach(function (booking) {
            const card = document.createElement("div");
            card.className = "booking";

            const details = [
                ["اسم الزبون", booking.customer_name],
                ["رقم الهاتف", booking.customer_phone],
                ["الوصول", booking.checkin],
                ["المغادرة", booking.checkout],
                ["عدد الضيوف", booking.guests],
                ["حالة الحجز", booking.status || "قيد الانتظار"]
            ];

            details.forEach(function ([label, value]) {
                const p = document.createElement("p");
                p.textContent = label + ": " + (value ?? "");
                card.appendChild(p);
            });

            const confirmButton = document.createElement("button");
            confirmButton.type = "button";
            confirmButton.textContent = "تأكيد الحجز";
            confirmButton.style.background = "#26834a";
            confirmButton.style.color = "white";

            confirmButton.addEventListener("click", function () {
                updateBookingStatus(booking.id, "confirmed");
            });

            const cancelButton = document.createElement("button");
            cancelButton.type = "button";
            cancelButton.textContent = "إلغاء الحجز";
            cancelButton.style.background = "#b83232";
            cancelButton.style.color = "white";

            cancelButton.addEventListener("click", function () {
                updateBookingStatus(booking.id, "cancelled");
            });

            card.appendChild(confirmButton);
            card.appendChild(cancelButton);

            bookingsList.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        bookingsList.textContent = "تعذر تحميل الحجوزات: " + error.message;
    }
}

async function updateBookingStatus(bookingId, newStatus) {
    try {
        const { error } = await db
            .from("bookings")
            .update({ status: newStatus })
            .eq("id", bookingId);

        if (error) {
            throw error;
        }

        alert(newStatus === "confirmed"
            ? "تم تأكيد الحجز بنجاح."
            : "تم إلغاء الحجز بنجاح.");

        await loadBookings();

    } catch (error) {
        console.error(error);
        alert("تعذر تحديث الحجز: " + error.message);
    }
}

async function logout() {
    try {
        const { error } = await db.auth.signOut();

        if (error) {
            throw error;
        }

        showLogin();
        showMessage("تم تسجيل الخروج.");

    } catch (error) {
        showMessage("تعذر تسجيل الخروج: " + error.message);
    }
}
// تحميل الغرف الموجودة
async function loadRooms() {
    const roomsList = document.getElementById("roomsList");

    roomsList.textContent = "جارٍ تحميل الغرف...";

    try {
        const { data, error } = await db
            .from("room_categories")
            .select("*")
            .order("id", { ascending: false });

        if (error) throw error;

        roomsList.replaceChildren();

        if (!data || data.length === 0) {
            roomsList.textContent = "لا توجد غرف مضافة حتى الآن.";
            return;
        }

        data.forEach(function(room) {
            const card = document.createElement("div");
            card.className = "booking";

            const details = [
                "اسم الغرفة: " + room.name,
                "السعر: " + room.price,
                "نوع الغرفة: " + room.room_type,
                "عدد الأسرّة: " + room.bed_count,
                "السعة: " + room.capacity,
                "الوصف: " + (room.description || "")
            ];

            details.forEach(function(item) {
                const p = document.createElement("p");
                p.textContent = item;
                card.appendChild(p);
            });

            if (room.image_url) {
                const image = document.createElement("img");
                image.src = room.image_url;
                image.alt = room.name;
                image.style.width = "100%";
                image.style.maxWidth = "300px";
                image.style.borderRadius = "8px";
                card.appendChild(image);
            }

            roomsList.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        roomsList.textContent = "تعذر تحميل الغرف: " + error.message;
    }
}
async function addRoom() {
    const name = document.getElementById("roomName").value.trim();
    const price = document.getElementById("roomPrice").value;
    const description = document.getElementById("roomDescription").value.trim();
    const roomType = document.getElementById("roomType").value;
    const bedCount = document.getElementById("bedCount").value;
    const capacity = document.getElementById("capacity").value;
    const imageFile = document.getElementById("roomImage").files[0];
    const roomMessage = document.getElementById("roomMessage");

    if (!name || !price || !imageFile) {
        roomMessage.textContent = "أدخل اسم الغرفة والسعر واختر صورة.";
        return;
    }

    roomMessage.textContent = "جارٍ إضافة الغرفة...";

    try {
        const fileName = Date.now() + "_" + imageFile.name;

        const { error: uploadError } = await db.storage
            .from("room-images")
            .upload(fileName, imageFile);

        if (uploadError) throw uploadError;

        const { data: imageData } = db.storage
            .from("room-images")
            .getPublicUrl(fileName);

        const { error: insertError } = await db
            .from("room_categories")
            .insert({
                name,
                price: Number(price),
                description,
                image_url: imageData.publicUrl,
                room_type: roomType,
                bed_count: Number(bedCount),
                capacity: Number(capacity)
            });

        if (insertError) throw insertError;

        roomMessage.textContent = "تمت إضافة الغرفة بنجاح.";
await loadRooms();
    } catch (error) {
        console.error(error);
        roomMessage.textContent = "تعذرت إضافة الغرفة: " + error.message;
    }
}

// تشغيل لوحة الإدارة
initializeAdmin();
