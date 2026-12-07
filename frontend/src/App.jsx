import { useEffect, useMemo, useState } from "react";
import {
  loginUser,
  registerUser,
  createListing,
  getListings,
  getListingById,
  getMyListings,
  updateListing,
  deleteListing
} from "./api.jsx";
import "./App.css";

const fallbackCategories = [
  { id: 1, name: "Textbooks" },
  { id: 2, name: "Electronics" },
  { id: 3, name: "Furniture" },
  { id: 4, name: "Clothing" },
  { id: 5, name: "School Supplies" },
  { id: 6, name: "Dorm Items" },
  { id: 7, name: "Appliances" },
  { id: 8, name: "Books & Media" },
  { id: 9, name: "Sports" },
  { id: 10, name: "Other" },
];

function normalizeListings(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.listings)) return data.listings;
  if (Array.isArray(data?.content)) return data.content;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

function App() {
  const [page, setPage] = useState("login");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [profile, setProfile] = useState({ name: "", bio: "", photo: "" });
  const [profileNotice, setProfileNotice] = useState("");

  const [listing, setListing] = useState({
    title: "",
    description: "",
    price: "",
    categoryId: "",
    image: null,
  });

  const [imagePreview, setImagePreview] = useState("");

  const [listings, setListings] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [editingListing, setEditingListing] = useState(null);
const [myListingsLoading, setMyListingsLoading] = useState(false);
const [myListingsError, setMyListingsError] = useState("");
  const [selectedListing, setSelectedListing] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
const [detailError, setDetailError] = useState("");
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactMessage, setContactMessage] = useState("");
  const [contactNotice, setContactNotice] = useState("");
  const [categories] = useState(fallbackCategories);
  const [listingPage, setListingPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingListings, setLoadingListings] = useState(false);
  const [listingsError, setListingsError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [categoryInput, setCategoryInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");

  useEffect(() => {
    document.title = "Swap Shop";
  }, []);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function updateListingField(event) {
    const { name, value, files } = event.target;

    if (name === "image") {
      const file = files?.[0] || null;

      setListing((previous) => ({
        ...previous,
        image: file,
      }));

      setImagePreview(file ? URL.createObjectURL(file) : "");
      return;
    }

    setListing((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function loadListings(pageToLoad = 0) {
    setLoadingListings(true);
    setListingsError("");

    try {
      const data = await getListings(pageToLoad);
      const newListings = normalizeListings(data);

      setListings((previous) =>
        pageToLoad === 0
          ? newListings
          : [...previous, ...newListings]
      );

      setListingPage(pageToLoad);

      if (typeof data?.hasMore === "boolean") {
        setHasMore(data.hasMore);
      } else if (typeof data?.last === "boolean") {
        setHasMore(!data.last);
      } else {
        setHasMore(
          newListings.length > 0 && newListings.length >= 10
        );
      }
    } catch (err) {
      setListingsError(
        err.message || "Could not load listings."
      );
      setListings([]);
      setHasMore(false);
    } finally {
      setLoadingListings(false);
    }
  }
  async function loadMyListings() {
  setMyListingsLoading(true);
  setMyListingsError("");

  try {
    const data = await getMyListings();
    setMyListings(normalizeListings(data));
  } catch (err) {
    setMyListingsError(
      err.message || "Could not load your listings."
    );
    setMyListings([]);
  } finally {
    setMyListingsLoading(false);
  }
}

async function openListingDetails(item) {
  setSelectedListing(item);
  setPage("details");
  setDetailLoading(true);
  setDetailError("");
  setShowContactForm(false);
  setContactMessage("");
  setContactNotice("");

  try {
    const data = await getListingById(item.id);

    setSelectedListing(data);
  } catch (err) {
    setDetailError(
      err.message || "Could not load listing details."
    );
  } finally {
    setDetailLoading(false);
  }
}

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      if (page === "register") {
        await registerUser(form);

        setMessage("Account created! You can now log in.");
        setPage("login");

        setForm({
          name: "",
          email: form.email,
          password: "",
        });
      } else {
        const user = await loginUser({
          email: form.email,
          password: form.password,
        });

        setLoggedIn(true);
        setUserEmail(user?.email || form.email);
        const profileKey = `swapshop-profile-${user?.email || form.email}`;
        try {
          const savedProfile = JSON.parse(localStorage.getItem(profileKey) || "null");
          setProfile(savedProfile || { name: user?.name || "", bio: "", photo: "" });
        } catch {
          setProfile({ name: user?.name || "", bio: "", photo: "" });
        }
        setProfileNotice("");
        const savedFavorites = localStorage.getItem(`swapshop-favorites-${user?.email || form.email}`);
        try { setFavorites(savedFavorites ? JSON.parse(savedFavorites) : []); }
        catch { setFavorites([]); }

        setForm({
          name: "",
          email: form.email,
          password: "",
        });

        setPage("browse");
        await loadListings(0);
      }
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateListing(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!loggedIn) {
      setMessage("Please log in to create a listing.");
      setPage("login");
      return;
    }

    if (!listing.title.trim()) {
      setError("Please enter an item name.");
      return;
    }

    if (!listing.price || Number(listing.price) <= 0) {
      setError("Price must be greater than zero.");
      return;
    }

    if (!listing.categoryId) {
      setError("Please choose a category.");
      return;
    }

    if (!listing.image) {
      setError("Please select an image for your item.");
      return;
    }

    setLoading(true);

    try {
      await createListing({
        title: listing.title.trim(),
        description: listing.description.trim(),
        price: listing.price,
        categoryId: listing.categoryId,
        image: listing.image,
      });

      setMessage("Your listing was created successfully!");

      setListing({
        title: "",
        description: "",
        price: "",
        categoryId: "",
        image: null,
      });

      setImagePreview("");

      setSearchInput("");
      setCategoryInput("");
      setActiveSearch("");
      setActiveCategory("");

      await loadListings(0);
    } catch (err) {
      setError(
        err.message || "Could not create listing. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }
  async function handleUpdateListing(event) {
  event.preventDefault();

  if (!editingListing) return;

  setMyListingsError("");
  setMyListingsLoading(true);

  try {
    await updateListing(editingListing);

    setEditingListing(null);
    await loadMyListings();

    setMessage("Listing updated successfully!");
  } catch (err) {
    setMyListingsError(
      err.message || "Could not update your listing."
    );
  } finally {
    setMyListingsLoading(false);
  }
}


async function handleDeleteListing(id) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this listing?"
  );

  if (!confirmed) return;

  setMyListingsError("");
  setMyListingsLoading(true);

  try {
    await deleteListing(id);

    setMyListings((previous) =>
      previous.filter((item) => item.id !== id)
    );

    await loadListings(0);

    setMessage("Listing deleted successfully!");
  } catch (err) {
    setMyListingsError(
      err.message || "Could not delete your listing."
    );
  } finally {
    setMyListingsLoading(false);
  }
}


  function applyFilters(event) {
    event.preventDefault();

    setActiveSearch(searchInput.trim().toLowerCase());
    setActiveCategory(categoryInput.trim().toLowerCase());
  }

  function clearFilters() {
    setSearchInput("");
    setCategoryInput("");
    setActiveSearch("");
    setActiveCategory("");
  }

  function changePage(nextPage) {
    setPage(nextPage);
    setError("");
    setMessage("");

    if (nextPage === "browse") {
      loadListings(0);
    }
  }

  function browseAsGuest() {
    setLoggedIn(false);
    setUserEmail("");
    setError("");
    setMessage("");
    clearFilters();
    setPage("browse");
    loadListings(0);
  }

  function logout() {
    setFavorites([]);
    setProfile({ name: "", bio: "", photo: "" });
    setProfileNotice("");
    setLoggedIn(false);
    setUserEmail("");
    setPage("login");
    setMessage("");
    setError("");
    setListings([]);
    clearFilters();
  }

  function handleProfilePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProfileNotice("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileNotice("Please choose an image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setProfile((previous) => ({ ...previous, photo: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  function saveProfile(event) {
    event.preventDefault();
    const profileToSave = { ...profile, name: profile.name.trim(), bio: profile.bio.trim() };
    localStorage.setItem(`swapshop-profile-${userEmail}`, JSON.stringify(profileToSave));
    setProfile(profileToSave);
    setProfileNotice("Your profile has been saved on this device!");
  }

  function toggleFavorite(item) {
    if (!loggedIn) {
      setMessage("Please log in or register to save favorites.");
      setError("");
      setPage("login");
      return;
    }

    const itemId = String(item.id);
    setFavorites((previous) => {
      const alreadySaved = previous.some((saved) => String(saved.id) === itemId);
      const updated = alreadySaved
        ? previous.filter((saved) => String(saved.id) !== itemId)
        : [...previous, item];
      localStorage.setItem(`swapshop-favorites-${userEmail}`, JSON.stringify(updated));
      return updated;
    });
  }

  function handleContactSeller(event) {
    event.preventDefault();

    if (!loggedIn) {
      setMessage("Please log in to contact the seller.");
      setPage("login");
      return;
    }

    if (!contactMessage.trim()) {
      setContactNotice("Please write a message before submitting.");
      return;
    }

    // Frontend prototype only: this does not deliver a message to a seller.
    setContactNotice(
      "Your message is ready! Seller messaging will be available once the backend is connected."
    );
    setContactMessage("");
  }

  function getImageUrl(imagePath) {
    if (!imagePath) return "";

    if (/^https?:\/\//i.test(imagePath)) {
      return imagePath;
    }

    const cleanPath = imagePath.replace(/^\/+/, "");

    return `http://localhost:8080/${cleanPath}`;
  }

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const title = String(
        item.title || item.name || ""
      ).toLowerCase();

      const description = String(
        item.description || ""
      ).toLowerCase();

      const category = String(
        item.categoryName ||
        item.category?.name ||
        item.category ||
        ""
      ).toLowerCase();

      const matchesSearch =
        !activeSearch ||
        title.includes(activeSearch) ||
        description.includes(activeSearch);

      const matchesCategory =
        !activeCategory || category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [listings, activeSearch, activeCategory]);

  return (
    <main className="auth-page">
      <div className="page-glow page-glow-one" />
      <div className="page-glow page-glow-two" />

      <section className="auth-layout">
        <header className="brand-header">
          <div className="brand-icon" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 8h18l-1.5 12h-15L3 8Z" />
              <path d="M8 9V6a4 4 0 0 1 8 0v3" />
            </svg>
          </div>

          <span>SWAP SHOP</span>
        </header>

        <section className="auth-card">
          {(loggedIn || page === "browse" || page === "details") ? (
            <>
              <nav className="marketplace-nav">
                <button
                  type="button"
                  className={page === "browse" ? "tab active" : "tab"}
                  onClick={() => changePage("browse")}
                >
                  Browse Listings
                </button>

                {loggedIn && (
  <button
    type="button"
    className={page === "my-listings" ? "tab active" : "tab"}
    onClick={() => {
      setPage("my-listings");
      loadMyListings();
    }}
  >
    My Listings
  </button>
)}

                {loggedIn && (
                  <button
                    type="button"
                    className={page === "favorites" ? "tab active" : "tab"}
                    onClick={() => setPage("favorites")}
                  >
                    ♥ My Favorites ({favorites.length})
                  </button>
                )}

                {loggedIn && (
                  <button
                    type="button"
                    className={page === "profile" ? "tab active" : "tab"}
                    onClick={() => {
                      setPage("profile");
                      setProfileNotice("");
                      loadMyListings();
                    }}
                  >
                    My Profile
                  </button>
                )}

                <button
                  type="button"
                  className={page === "create" ? "tab active" : "tab"}
                  onClick={() => {
                    if (loggedIn) {
                      changePage("create");
                    } else {
                      setMessage(
                        "Please log in or register to create a listing."
                      );
                      setError("");
                      setPage("login");
                    }
                  }}
                >
                  Create Listing
                </button>

                {loggedIn ? (
                  <button
                    type="button"
                    className="text-button"
                    onClick={logout}
                  >
                    Log out
                  </button>
                ) : (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => changePage("login")}
                  >
                    Log in / Register
                  </button>
                )}
              </nav>

              {page === "browse" && (
                <section className="browse-section">
                  <div className="marketplace-hero">
                    <div className="marketplace-hero-copy">
                      <span className="hero-eyebrow">THE CAMPUS MARKETPLACE</span>
                      <h1>Good finds.<br />Great campus deals.</h1>
                      <p>
                        Give great things a second life. Discover affordable
                        finds from your campus community.
                      </p>
                      <div className="hero-welcome">
                        {loggedIn ? (
                          <>Welcome back, <strong>{userEmail}</strong></>
                        ) : (
                          <>Browsing as a guest · <strong>Everyone is welcome to explore</strong></>
                        )}
                      </div>
                    </div>
                    <div className="marketplace-hero-art" aria-hidden="true">
                      <span className="hero-spark hero-spark-one">✳</span>
                      <span className="hero-spark hero-spark-two">✦</span>
                      <div className="hero-bag">🛍️</div>
                      <span className="hero-art-caption">Buy less new.<br />Swap more smart.</span>
                    </div>
                  </div>

                  {!loggedIn && (
                    <p className="guest-notice">
                      You can browse listings without an account.
                      Log in to create your own listing.
                    </p>
                  )}

                  {listingsError && (
                    <p className="notice error" role="alert">
                      {listingsError}
                    </p>
                  )}

                  <form
                    className="browse-filters"
                    onSubmit={applyFilters}
                  >
                    <label className="form-field">
                      <span>Search listings</span>

                      <input
                        type="search"
                        value={searchInput}
                        onChange={(event) =>
                          setSearchInput(event.target.value)
                        }
                        placeholder="Search by item name or description..."
                      />
                    </label>

                    <label className="form-field">
                      <span>Category</span>

                      <select
                        value={categoryInput}
                        onChange={(event) =>
                          setCategoryInput(event.target.value)
                        }
                      >
                        <option value="">All categories</option>

                        {categories.map((category) => (
                          <option
                            key={category.id}
                            value={category.name}
                          >
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="browse-filter-actions">
                      <button
                        type="submit"
                        className="primary-button"
                      >
                        Search
                      </button>

                      <button
                        type="button"
                        className="text-button"
                        onClick={clearFilters}
                      >
                        Clear filters
                      </button>
                    </div>
                  </form>

                  {loadingListings && (
                    <p className="loading-message">
                      Loading listings...
                    </p>
                  )}

                  {!loadingListings &&
                    !listingsError &&
                    filteredListings.length === 0 && (
                      <p className="empty-listings">
                        {activeSearch || activeCategory
                          ? "No listings match your search. Try different keywords or clear the filters."
                          : "No listings found yet. Be the first to post an item!"}
                      </p>
                    )}
 
                  <div className="results-toolbar">
                    <div>
                      <span className="results-eyebrow">YOUR NEXT GREAT FIND</span>
                      <h2>Explore listings</h2>
                    </div>
                    <span className="results-count">
                      {filteredListings.length} {filteredListings.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <div className="listing-grid">
                    {filteredListings.map((item) => {
                      const itemTitle =
                        item.title ||
                        item.name ||
                        "Untitled listing";

                      const imagePath =
                        item.imagePath ||
                        item.imageUrl ||
                        item.image;

                      const itemCategory =
                        item.categoryName ||
                        item.category?.name ||
                        item.category ||
                        "Uncategorized";

                      return (
                       <article
  className="listing-card"
  key={item.id}
  onClick={() => openListingDetails(item)}
  role="button"
  tabIndex={0}
  onKeyDown={(event) => {
  if (event.key === "Enter") {
    openListingDetails(item);
  }
}}
>
                          {imagePath ? (
                            <img
                              className="listing-image"
                              src={getImageUrl(imagePath)}
                              alt={itemTitle}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="listing-image-placeholder">
                              No image available
                            </div>
                          )}

                          <div className="listing-details">
                            {loggedIn && (
                              <button
                                type="button"
                                className={`favorite-button ${favorites.some((saved) => String(saved.id) === String(item.id)) ? "is-favorite" : ""}`}
                                aria-label={favorites.some((saved) => String(saved.id) === String(item.id)) ? "Remove from favorites" : "Save to favorites"}
                                title={favorites.some((saved) => String(saved.id) === String(item.id)) ? "Remove favorite" : "Save favorite"}
                                onClick={(event) => { event.stopPropagation(); toggleFavorite(item); }}
                              >
                                {favorites.some((saved) => String(saved.id) === String(item.id)) ? "♥" : "♡"}
                              </button>
                            )}
                            <h2>{itemTitle}</h2>

                            <p className="listing-price">
                              ${Number(item.price || 0).toFixed(2)}
                            </p>

                            <p className="listing-category">
                              {itemCategory}
                            </p>

                            <p className="listing-description">
                              {item.description ||
                                "No description provided."}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {hasMore &&
                    !activeSearch &&
                    !activeCategory && (
                      <button
                        type="button"
                        className="primary-button"
                        disabled={loadingListings}
                        onClick={() =>
                          loadListings(listingPage + 1)
                        }
                      >
                        {loadingListings
                          ? "Loading..."
                          : "Load more listings"}
                      </button>
                    )}
                </section>
              )}
{page === "profile" && loggedIn && (
  <section className="browse-section student-profile-page">
    <div className="card-heading">
      <h1>My Student Profile</h1>
      <p>Make your Swap Shop profile feel like yours.</p>
    </div>
    <form className="student-profile-card" onSubmit={saveProfile}>
      <div className="profile-photo-area">
        {profile.photo ? (
          <img src={profile.photo} alt="Your profile" className="profile-photo" />
        ) : (
          <div className="profile-photo-placeholder">{(profile.name || userEmail || "S").charAt(0).toUpperCase()}</div>
        )}
        <label className="profile-upload-label">
          Choose profile photo
          <input type="file" accept="image/*" onChange={handleProfilePhoto} />
        </label>
        <p className="profile-hint">Image files up to 2 MB</p>
      </div>
      <div className="profile-fields">
        <label htmlFor="profile-name">Display name</label>
        <input id="profile-name" type="text" value={profile.name} onChange={(event) => setProfile((previous) => ({ ...previous, name: event.target.value }))} placeholder="Your name" maxLength={60} />
        <label htmlFor="profile-email">University email</label>
        <input id="profile-email" type="email" value={userEmail} readOnly />
        <label htmlFor="profile-bio">About me</label>
        <textarea id="profile-bio" value={profile.bio} onChange={(event) => setProfile((previous) => ({ ...previous, bio: event.target.value }))} placeholder="Tell other students a little about yourself..." rows={4} maxLength={300} />
        <p className="profile-hint">{profile.bio.length}/300 characters</p>
        <button type="submit" className="primary-button">Save Profile</button>
        {profileNotice && <p className="profile-notice">{profileNotice}</p>}
      </div>
    </form>
    <div className="profile-listings-section">
      <h2>My Listings</h2>
      {myListingsLoading ? <p>Loading your listings...</p> : myListingsError ? <p className="notice error">{myListingsError}</p> : myListings.length === 0 ? <p>You haven't posted any listings yet.</p> : (
        <div className="listing-grid">
          {myListings.map((item) => (
            <article className="listing-card" key={item.id} onClick={() => openListingDetails(item)}>
              {(item.imagePath || item.imageUrl || item.image) ? <img className="listing-image" src={getImageUrl(item.imagePath || item.imageUrl || item.image)} alt={item.title || "Your listing"} /> : <div className="listing-image-placeholder">No image available</div>}
              <div className="listing-details">
                <h3>{item.title || "Untitled listing"}</h3>
                <p className="listing-price">${Number(item.price || 0).toFixed(2)}</p>
                <p className="listing-category">{item.status || "Active listing"}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
    <p className="profile-storage-note">Profile details and photo are currently saved only in this browser. They are not yet shared with other students or synced across devices.</p>
  </section>
)}

{page === "favorites" && loggedIn && (
  <section className="browse-section favorites-page">
    <div className="card-heading">
      <h1>My Favorites ♥</h1>
      <p>Your saved campus finds, all in one place.</p>
    </div>
    {favorites.length === 0 ? (
      <div className="favorites-empty">
        <span>♡</span>
        <h2>No favorites saved yet</h2>
        <p>Browse listings and tap the heart to keep track of items you love.</p>
        <button type="button" className="primary-button" onClick={() => changePage("browse")}>Explore listings</button>
      </div>
    ) : (
      <div className="listing-grid">
        {favorites.map((item) => (
          <article className="listing-card" key={item.id}>
            {(item.imagePath || item.imageUrl || item.image) ? (
              <img className="listing-image" src={getImageUrl(item.imagePath || item.imageUrl || item.image)} alt={item.title || item.name || "Saved listing"} />
            ) : <div className="listing-image-placeholder">No image available</div>}
            <div className="listing-details">
              <button type="button" className="favorite-button is-favorite" onClick={() => toggleFavorite(item)} aria-label="Remove from favorites">♥</button>
              <h2>{item.title || item.name || "Untitled listing"}</h2>
              <p className="listing-price">${Number(item.price || 0).toFixed(2)}</p>
              <p className="listing-category">{item.categoryName || item.category?.name || item.category || "Uncategorized"}</p>
              <button type="button" className="text-button" onClick={() => openListingDetails(item)}>View listing →</button>
            </div>
          </article>
        ))}
      </div>
    )}
  </section>
)}

{page === "details" && selectedListing && (
  <section className="browse-section">
    {detailLoading && (
  <p className="loading-message">
    Loading listing details...
  </p>
)}

{detailError && (
  <p className="notice error">
    {detailError}
  </p>
)}
    <button
      type="button"
      className="text-button"
      onClick={() => setPage("browse")}
    >
      ← Back to Listings
    </button>

    <div className="card-heading">
      <h1>{selectedListing.title || selectedListing.name}</h1>
    </div>

    <div className="listing-details-page">
      {(selectedListing.imagePath ||
        selectedListing.imageUrl ||
        selectedListing.image) && (
        <img
          className="listing-detail-image"
          src={getImageUrl(
            selectedListing.imagePath ||
            selectedListing.imageUrl ||
            selectedListing.image
          )}
          alt={selectedListing.title || selectedListing.name}
        />
      )}

      <h2>
        ${Number(selectedListing.price || 0).toFixed(2)}
      </h2>

      <p>
        <strong>Category:</strong>{" "}
        {selectedListing.categoryName ||
          selectedListing.category?.name ||
          selectedListing.category ||
          "Uncategorized"}
      </p>

      <h3>Description</h3>

      <p>
        {selectedListing.description ||
          "No description provided."}
      </p>

      {loggedIn ? (
        <div className="contact-seller-section">
          {!showContactForm ? (
            <button
              type="button"
              className="primary-button contact-seller-button"
              onClick={() => {
                setShowContactForm(true);
                setContactNotice("");
              }}
            >
              Contact Seller
            </button>
          ) : (
            <form className="contact-seller-form" onSubmit={handleContactSeller}>
              <h3>Contact the Seller</h3>
              <p>Ask a question or let the seller know you're interested in this item.</p>
              <label className="form-field">
                <span>Your message</span>
                <textarea
                  value={contactMessage}
                  onChange={(event) => setContactMessage(event.target.value)}
                  placeholder="Hi! Is this item still available?"
                  rows={4}
                  maxLength={1000}
                  required
                />
              </label>
              {contactNotice && (
                <p className="notice success" role="status">{contactNotice}</p>
              )}
              <div className="contact-seller-actions">
                <button type="submit" className="primary-button">Send Message</button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setShowContactForm(false);
                    setContactMessage("");
                    setContactNotice("");
                  }}
                >
                  Cancel
                </button>
              </div>
              <p className="contact-prototype-note">
                Preview only: messages are not delivered to sellers yet.
              </p>
            </form>
          )}
        </div>
      ) : (
        <p className="contact-login-note">
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setMessage("Please log in to contact the seller.");
              setPage("login");
            }}
          >
            Log in
          </button>{" "}
          to contact the seller.
        </p>
      )}
    </div>
  </section>
)}
{page === "my-listings" && loggedIn && (
  <section className="browse-section">
    <div className="card-heading">
      <h1>My Listings</h1>
      <p>Manage the items you've posted on Swap Shop.</p>
    </div>

    {editingListing && (
  <form onSubmit={handleUpdateListing}>
    <h2>Edit Listing</h2>

    <label className="form-field">
      <span>Item name</span>
      <input
        value={editingListing.title}
        onChange={(event) =>
          setEditingListing({
            ...editingListing,
            title: event.target.value,
          })
        }
        required
      />
    </label>

    <label className="form-field">
      <span>Description</span>
      <textarea
        value={editingListing.description}
        onChange={(event) =>
          setEditingListing({
            ...editingListing,
            description: event.target.value,
          })
        }
        required
      />
    </label>

    <label className="form-field">
      <span>Price ($)</span>
      <input
        type="number"
        min="0.01"
        step="0.01"
        value={editingListing.price}
        onChange={(event) =>
          setEditingListing({
            ...editingListing,
            price: event.target.value,
          })
        }
        required
      />
    </label>

    <label className="form-field">
      <span>Category</span>
      <select
        value={editingListing.categoryId}
        onChange={(event) =>
          setEditingListing({
            ...editingListing,
            categoryId: event.target.value,
          })
        }
        required
      >
        <option value="">Choose a category</option>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
    </label>

    <button type="submit" className="primary-button">
      Save Changes
    </button>

    <button
      type="button"
      className="text-button"
      onClick={() => setEditingListing(null)}
    >
      Cancel
    </button>
  </form>
)}

    {myListingsLoading && (
      <p className="loading-message">Loading your listings...</p>
    )}

    {myListingsError && (
      <p className="notice error">{myListingsError}</p>
    )}

    {!myListingsLoading &&
      !myListingsError &&
      myListings.length === 0 && (
        <p className="empty-listings">
          You haven't posted any listings yet.
        </p>
      )}

    <div className="listing-grid">
      {myListings.map((item) => (
        <article className="listing-card" key={item.id}>
          {(item.imagePath || item.imageUrl || item.image) && (
            <img
              className="listing-image"
              src={getImageUrl(
                item.imagePath || item.imageUrl || item.image
              )}
              alt={item.title || item.name}
            />
          )}

          <div className="listing-details">
            <h2>{item.title || item.name}</h2>
            <p className="listing-price">
              ${Number(item.price || 0).toFixed(2)}
            </p>
            <p className="listing-category">
              {item.categoryName || "Uncategorized"}
            </p>
            <p>Status: {item.status || "AVAILABLE"}</p>
           <button
  type="button"
  className="primary-button"
  onClick={() => {
    setEditingListing({
      id: item.id,
      title: item.title || item.name || "",
      description: item.description || "",
      price: item.price || "",
      categoryId: item.categoryId || "",
      image: null,
    });
  }}
>
  Edit Listing
</button>



<button
  type="button"
  className="text-button"
  onClick={() => handleDeleteListing(item.id)}
>
  Delete Listing
</button>
          </div>
        </article>
      ))}
    </div>

  </section>
)}
              {page === "create" && loggedIn && (
                <>
                  <div className="card-heading">
                    <h1>Create a listing</h1>

                    <p>
                      Signed in as <strong>{userEmail}</strong>
                    </p>

                    <p>
                      Give your item a second life on campus.
                    </p>
                  </div>

                  <form onSubmit={handleCreateListing}>
                    <label className="form-field">
                      <span>Item name</span>

                      <input
                        name="title"
                        value={listing.title}
                        onChange={updateListingField}
                        placeholder="e.g. Biology textbook"
                        maxLength={150}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Description</span>

                      <textarea
                        name="description"
                        value={listing.description}
                        onChange={updateListingField}
                        placeholder="Describe the item's condition and details"
                        maxLength={2000}
                        rows={4}
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Price ($)</span>

                      <input
                        name="price"
                        type="number"
                        value={listing.price}
                        onChange={updateListingField}
                        placeholder="0.00"
                        min="0.01"
                        step="0.01"
                        required
                      />
                    </label>

                    <label className="form-field">
                      <span>Category</span>

                      <select
                        name="categoryId"
                        value={listing.categoryId}
                        onChange={updateListingField}
                        required
                      >
                        <option value="">
                          Choose a category
                        </option>

                        {categories.map((category) => (
                          <option
                            key={category.id}
                            value={category.id}
                          >
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="form-field">
                      <span>Item image (required)</span>

                      <input
                        name="image"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={updateListingField}
                        required
                      />
                    </label>

                    {imagePreview && (
                      <div className="image-preview">
                        <p>Image preview</p>

                        <img
                          src={imagePreview}
                          alt="Preview of your listing"
                          style={{
                            display: "block",
                            maxWidth: "100%",
                            maxHeight: "240px",
                            objectFit: "contain",
                            borderRadius: "12px",
                          }}
                        />
                      </div>
                    )}

                    {error && (
                      <p className="notice error" role="alert">
                        {error}
                      </p>
                    )}

                    {message && (
                      <p className="notice success" role="status">
                        {message}
                      </p>
                    )}

                    <button
                      className="primary-button"
                      type="submit"
                      disabled={loading}
                    >
                      {loading
                        ? "Creating listing..."
                        : "Create listing"}
                    </button>
                  </form>
                </>
              )}
            </>
          ) : (
            <>
              <div className="card-heading">
                <h1>Your campus marketplace starts here.</h1>

                <p>
                  {page === "register"
                    ? "Create an account to join your campus community."
                    : "Log in to your student marketplace."}
                </p>
              </div>

              <div className="tabs">
                <button
                  type="button"
                  className={
                    page === "login" ? "tab active" : "tab"
                  }
                  onClick={() => changePage("login")}
                >
                  Log in
                </button>

                <button
                  type="button"
                  className={
                    page === "register" ? "tab active" : "tab"
                  }
                  onClick={() => changePage("register")}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                {page === "register" && (
                  <label className="form-field">
                    <span>Full name</span>

                    <input
                      name="name"
                      value={form.name}
                      onChange={updateField}
                      placeholder="Your full name"
                      autoComplete="name"
                      required
                    />
                  </label>
                )}

                <label className="form-field">
                  <span>Email</span>

                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={updateField}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                </label>

                <label className="form-field">
                  <span>Password</span>

                  <input
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={updateField}
                    placeholder={
                      page === "register"
                        ? "At least 8 characters"
                        : "Enter your password"
                    }
                    autoComplete={
                      page === "register"
                        ? "new-password"
                        : "current-password"
                    }
                    minLength={
                      page === "register" ? 8 : undefined
                    }
                    required
                  />
                </label>

                {error && (
                  <p className="notice error" role="alert">
                    {error}
                  </p>
                )}

                {message && (
                  <p className="notice success" role="status">
                    {message}
                  </p>
                )}

                <button
                  className="primary-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Please wait..."
                    : page === "register"
                      ? "Create account"
                      : "Log in"}

                  {!loading && (
                    <span aria-hidden="true"> →</span>
                  )}
                </button>
              </form>

              <p className="switch-prompt">
                {page === "login"
                  ? "New to Swap Shop?"
                  : "Already have an account?"}{" "}

                <button
                  type="button"
                  className="text-button"
                  onClick={() =>
                    changePage(
                      page === "login" ? "register" : "login"
                    )
                  }
                >
                  {page === "login" ? "Register" : "Log in"}
                </button>
              </p>

              <div className="guest-browse-section">
                <p>Just looking around?</p>

                <button
                  type="button"
                  className="text-button"
                  onClick={browseAsGuest}
                >
                  Continue as Guest — Browse Listings
                </button>
              </div>
            </>
          )}
        </section>

        <footer className="page-footer">
          Made for your campus community.
        </footer>
      </section>
    </main>
  );
}

export default App;