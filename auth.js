/**
 * Sentinel Auth Component JavaScript Logic
 * Handles tab switching, password toggling, client-side validation, and form feedback.
 */

// Tab Switching
function switchAuthTab(tab) {
  const tabLogin = document.getElementById('tabLogin');
  const tabSignup = document.getElementById('tabSignup');
  const formLogin = document.getElementById('formLogin');
  const formSignup = document.getElementById('formSignup');
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');

  hideAlert();
  clearErrors();

  if (tab === 'login') {
    tabLogin.classList.add('active');
    tabLogin.setAttribute('aria-selected', 'true');
    tabSignup.classList.remove('active');
    tabSignup.setAttribute('aria-selected', 'false');

    formLogin.style.display = 'flex';
    formSignup.style.display = 'none';

    authTitle.textContent = 'Welcome back';
    authSubtitle.textContent = 'Please enter your credentials to access your account';
  } else {
    tabSignup.classList.add('active');
    tabSignup.setAttribute('aria-selected', 'true');
    tabLogin.classList.remove('active');
    tabLogin.setAttribute('aria-selected', 'false');

    formSignup.style.display = 'flex';
    formLogin.style.display = 'none';

    authTitle.textContent = 'Create an account';
    authSubtitle.textContent = 'Join Sentinel today and streamline your workflow';
  }
}

// Password Visibility Toggle
function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;

  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🔒';
    btn.setAttribute('aria-label', 'Hide password');
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
    btn.setAttribute('aria-label', 'Show password');
  }
}

// Helper: Show Alert Banner
function showAlert(message, type = 'error') {
  const banner = document.getElementById('alertBanner');
  const icon = document.getElementById('alertIcon');
  const msg = document.getElementById('alertMessage');

  banner.className = `alert-banner ${type}`;
  icon.textContent = type === 'error' ? '⚠️' : '✅';
  msg.textContent = message;
  banner.style.display = 'flex';
}

function hideAlert() {
  const banner = document.getElementById('alertBanner');
  if (banner) banner.style.display = 'none';
}

// Clear Validation Errors
function clearErrors() {
  document.querySelectorAll('.error-text').forEach(el => el.textContent = '');
  document.querySelectorAll('.form-input').forEach(el => el.classList.remove('is-invalid'));
}

// Input Field Validation Rules
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
}

// Handle Login Form Submission
function handleLoginSubmit(e) {
  e.preventDefault();
  clearErrors();
  hideAlert();

  const emailInput = document.getElementById('loginEmail');
  const passwordInput = document.getElementById('loginPassword');
  let isValid = true;

  if (!emailInput.value.trim()) {
    setError(emailInput, 'loginEmailError', 'Email address is required');
    isValid = false;
  } else if (!validateEmail(emailInput.value.trim())) {
    setError(emailInput, 'loginEmailError', 'Please enter a valid email address');
    isValid = false;
  }

  if (!passwordInput.value) {
    setError(passwordInput, 'loginPasswordError', 'Password is required');
    isValid = false;
  }

  if (!isValid) {
    showAlert('Please correct the highlighted fields before submitting.', 'error');
    return;
  }

  // Simulated Login Success
  showAlert(`Welcome back! Authenticating ${emailInput.value}...`, 'success');
  console.log('Login successful:', { email: emailInput.value });
}

// Handle Sign Up Form Submission
function handleSignupSubmit(e) {
  e.preventDefault();
  clearErrors();
  hideAlert();

  const nameInput = document.getElementById('signupName');
  const emailInput = document.getElementById('signupEmail');
  const passwordInput = document.getElementById('signupPassword');
  const confirmPasswordInput = document.getElementById('signupConfirmPassword');
  const termsCheck = document.getElementById('termsCheck');
  let isValid = true;

  if (!nameInput.value.trim()) {
    setError(nameInput, 'signupNameError', 'Full name is required');
    isValid = false;
  }

  if (!emailInput.value.trim()) {
    setError(emailInput, 'signupEmailError', 'Email address is required');
    isValid = false;
  } else if (!validateEmail(emailInput.value.trim())) {
    setError(emailInput, 'signupEmailError', 'Please enter a valid email address');
    isValid = false;
  }

  if (!passwordInput.value) {
    setError(passwordInput, 'signupPasswordError', 'Password is required');
    isValid = false;
  } else if (passwordInput.value.length < 8) {
    setError(passwordInput, 'signupPasswordError', 'Password must be at least 8 characters');
    isValid = false;
  }

  if (!confirmPasswordInput.value) {
    setError(confirmPasswordInput, 'signupConfirmPasswordError', 'Please confirm your password');
    isValid = false;
  } else if (confirmPasswordInput.value !== passwordInput.value) {
    setError(confirmPasswordInput, 'signupConfirmPasswordError', 'Passwords do not match');
    isValid = false;
  }

  if (!isValid) {
    showAlert('Please correct the errors in the form.', 'error');
    return;
  }

  if (!termsCheck.checked) {
    showAlert('You must accept the Terms of Service & Privacy Policy to sign up.', 'error');
    return;
  }

  // Simulated Sign Up Success
  showAlert(`Account created successfully for ${nameInput.value}! Redirecting...`, 'success');
  console.log('Sign up successful:', { name: nameInput.value, email: emailInput.value });
}

// Helper: Set Field Error
function setError(inputElement, errorTextId, message) {
  inputElement.classList.add('is-invalid');
  const errorEl = document.getElementById(errorTextId);
  if (errorEl) {
    errorEl.textContent = message;
  }
}

// Handle Forgot Password Click
function handleForgotPassword(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value.trim();
  if (email && validateEmail(email)) {
    showAlert(`Password reset instructions sent to ${email}`, 'success');
  } else {
    showAlert('Please enter a valid email address in the field above to reset password.', 'error');
    document.getElementById('loginEmail').focus();
  }
}

// Handle Social Authentication
function handleSocialAuth(provider) {
  showAlert(`Connecting to ${provider} authentication...`, 'success');
}
