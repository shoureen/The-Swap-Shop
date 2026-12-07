
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

async function request(endpoint, options = {}) {
  const headers = { ...options.headers };

  if (!(options.body instanceof FormData) && options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers,
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    throw new Error(
      data.message || data.error || `Request failed (${response.status})`
    );
  }

  return data;
}

// REGISTER
export function registerUser({ name, email, password }) {
  return request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });
}

// LOGIN
export function loginUser({ email, password }) {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

// GET LISTINGS + SEARCH + CATEGORY FILTER
export function getListings(page = 0, filters = {}) {
  const params = new URLSearchParams();

  params.set("page", String(page));

  if (filters.keyword?.trim()) {
    params.set("keyword", filters.keyword.trim());
  }

  if (filters.categoryId) {
    params.set("categoryId", String(filters.categoryId));
  }

  return request(`/api/listings?${params.toString()}`);
}

// GET ALL CATEGORIES
export function getCategories() {
  return request("/api/categories");
}

// GET ONE LISTING BY ID
export function getListingById(id) {
  return request(`/api/listings/${encodeURIComponent(id)}`);
}

// CREATE LISTING
export function createListing({
  title,
  description,
  price,
  categoryId,
  image,
}) {
  const formData = new FormData();

  formData.append("title", title);
  formData.append("description", description);
  formData.append("price", price);
  formData.append("categoryId", categoryId);
  formData.append("image", image);

  return request("/api/listings", {
    method: "POST",
    body: formData,
  });
}

// GET MY LISTINGS
export function getMyListings() {
  return request("/api/listings/my-listings");
}

// UPDATE LISTING
export function updateListing({
  id,
  title,
  description,
  price,
  categoryId,
  image,
}) {
  const formData = new FormData();

  formData.append("title", title);
  formData.append("description", description);
  formData.append("price", price);
  formData.append("categoryId", categoryId);

  if (image) {
    formData.append("image", image);
  }

  return request(`/api/listings/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: formData,
  });
}

export function deleteListing(id) {
  return request(`/api/listings/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
   
}