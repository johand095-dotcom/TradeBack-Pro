/* =========================================================
   ELT VEHICLE SUITE
   PDI OPERATIONS MODULE v1.0

   SECTION 1
   SUPABASE CONNECTION + AUTHENTICATION
========================================================= */


/* =========================================================
   SUPABASE CONFIGURATION
========================================================= */

/*
  IMPORTANT:
  Use the SAME Project URL and Publishable Key
  already used in receiving.js.
*/

const SUPABASE_URL =
 'https://upkmtznkhfbwadofaxno.supabase.co';

const SUPABASE_KEY =
  'sb_publishable_Al-SumF_BuGOzzwpIX_yBw_LwGJUYet';


const supabaseClient =
  window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
window.supabaseClient = supabaseClient;

/* =========================================================
   APPLICATION STATE
========================================================= */

let pdiSession = null;
let pdiUserProfile = null;


/* =========================================================
   LOGIN MESSAGE
========================================================= */

function setPdiLoginMessage(
  message,
  isError = true
) {

  const element =
    document.getElementById(
      'pdiLoginMessage'
    );

  if (!element) return;

  element.textContent = message;

  element.style.color =
    isError
      ? '#b42318'
      : '#198754';
}


/* =========================================================
   SHOW / HIDE LOGIN
========================================================= */

function showPdiLogin() {

  const loginScreen =
    document.getElementById(
      'pdiLoginScreen'
    );

  if (loginScreen) {
    loginScreen.style.display = 'flex';
  }
}


function hidePdiLogin() {

  const loginScreen =
    document.getElementById(
      'pdiLoginScreen'
    );

  if (loginScreen) {
    loginScreen.style.display = 'none';
  }
}


/* =========================================================
   UPDATE SIGNED-IN USER DISPLAY
========================================================= */
function updateSignedInUser() {

  const display =
    document.getElementById(
      'signedInUser'
    );

  if (!display) return;


  if (pdiUserProfile) {

    const roles =
      pdiUserProfile.roles || [];


    display.textContent =
      `${pdiUserProfile.full_name} · ${
        pdiUserProfile.is_admin
          ? 'Administrator'
          : roles.join(', ')
      }`;

    return;
  }


  const email =
    pdiSession?.user?.email;


  display.textContent =
    email
      ? `Signed in: ${email}`
      : 'Not signed in';
}
async function loadPdiUserProfile() {

  if (!pdiSession?.user?.id) {

    pdiUserProfile = null;

    return false;
  }


  const {
    data,
    error
  } =
    await supabaseClient
      .from('user_profiles')
      .select(`
        user_id,
        full_name,
        email,
        roles,
        is_admin,
        is_active
      `)
      .eq(
        'user_id',
        pdiSession.user.id
      )
      .single();


  if (error) {

    console.error(
      'Could not load PDI user profile:',
      error
    );

    pdiUserProfile = null;

    return false;
  }


  pdiUserProfile =
    data;


  updateSignedInUser();


  return true;
}

  


/* =========================================================
   SIGN IN
========================================================= */

async function signInPdiUser() {

  const email =
    document.getElementById(
      'pdiLoginEmail'
    )?.value.trim();


  const password =
    document.getElementById(
      'pdiLoginPassword'
    )?.value;


  const button =
    document.getElementById(
      'pdiLoginButton'
    );


  if (!email || !password) {

    setPdiLoginMessage(
      'Please enter your email address and password.'
    );

    return;
  }


  if (button) {

    button.disabled = true;

    button.textContent =
      'Signing in...';
  }


  setPdiLoginMessage(
    'Checking your account...',
    false
  );


  try {

    const {
      data,
      error
    } =
      await supabaseClient.auth
        .signInWithPassword({
          email,
          password
        });


    if (error) {

      console.error(
        'PDI login failed:',
        error
      );


      setPdiLoginMessage(
        'Sign-in failed. Please check your email address and password.'
      );

      return;
    }


    pdiSession =
      data.session;
await loadPdiUserProfile();
    if (!await window.eltModuleGuard(supabaseClient,'pdi',pdiSession?.user?.id)) { showPdiLogin(); return; }

    updateSignedInUser();


    setPdiLoginMessage(
      'Signed in successfully.',
      false
    );


    hidePdiLogin();


    console.log(
      'PDI user authenticated:',
      pdiSession?.user?.email
    );
    await loadPdiCases();


    /*
      Dashboard loading will be added
      in Section 2.
    */

  } catch (error) {

    console.error(
      'Unexpected PDI login error:',
      error
    );


    setPdiLoginMessage(
      'An unexpected login error occurred.'
    );

  } finally {

    if (button) {

      button.disabled = false;

      button.textContent =
        'Sign In';
    }
  }
}


/* =========================================================
   SIGN OUT
========================================================= */

async function signOutPdiUser() {

  try {

    const { error } =
      await supabaseClient.auth
        .signOut();


    if (error) {

      console.error(
        'PDI sign-out failed:',
        error
      );

      return;
    }


    pdiSession = null;


    updateSignedInUser();


    showPdiLogin();


    document.getElementById(
      'pdiLoginPassword'
    ).value = '';


    setPdiLoginMessage(
      '',
      false
    );


  } catch (error) {

    console.error(
      'Unexpected PDI sign-out error:',
      error
    );
  }
}


/* =========================================================
   INITIAL SESSION CHECK
========================================================= */

async function initialisePdiAuthentication() {

  try {

    const {
      data: { session },
      error
    } =
      await supabaseClient.auth
        .getSession();


    if (error) {

      console.error(
        'Could not read PDI session:',
        error
      );

      showPdiLogin();

      return;
    }


    pdiSession =
      session;
      if (session) {
  await loadPdiUserProfile();
  if (!await window.eltModuleGuard(supabaseClient,'pdi',session.user.id)) { showPdiLogin(); return; }
}


    updateSignedInUser();


    if (session) {

      hidePdiLogin();

      console.log(
        'Existing PDI session restored:',
        session.user.email
      );
      await loadPdiCases();

    } else {

      showPdiLogin();
    }


  } catch (error) {

    console.error(
      'PDI authentication startup failed:',
      error
    );

    showPdiLogin();
  }
}


/* =========================================================
   AUTH STATE CHANGES
========================================================= */

supabaseClient.auth.onAuthStateChange(
  (event, session) => {

    pdiSession =
      session;


    updateSignedInUser();


    if (event === 'SIGNED_OUT') {

      showPdiLogin();
    }


    if (
      event === 'SIGNED_IN' &&
      session
    ) {

      // Login and startup handlers reveal the app only after checking permissions.
    }
  }
);


/* =========================================================
   EVENT LISTENERS
========================================================= */

document
  .getElementById(
    'pdiLoginButton'
  )
  ?.addEventListener(
    'click',
    signInPdiUser
  );


document
  .getElementById(
    'pdiLoginPassword'
  )
  ?.addEventListener(
    'keydown',
    event => {

      if (event.key === 'Enter') {

        signInPdiUser();
      }
    }
  );


document
  .getElementById(
    'signOutPdiButton'
  )
  ?.addEventListener(
    'click',
    signOutPdiUser
  );


document
  .getElementById(
    'refreshPdiButton'
  )
  ?.addEventListener(
    'click',
    async () => {

     wloadPdiCases();
    }
  );


/* =========================================================
   START MODULE
========================================================= */

initialisePdiAuthentication();
/* =========================================================
   SECTION 2
   LOAD LIVE PDI CASES + DASHBOARD
========================================================= */

let pdiCases = [];
let pdiStepTemplates = [];

/* =========================================================
   HELPERS
========================================================= */

async function loadReceivingPhotos(receivingNo) {

    if (!receivingNo) {
        return [];
    }

    const {
        data,
        error
    } =
        await supabaseClient
            .from('receiving_photos')
            .select(`
                id,
                receiving_no,
                photo_type,
                storage_path,
                latitude,
                longitude,
                captured_at,
                location_text,
                street_address,
                created_at
            `)
            .eq(
                'receiving_no',
                receivingNo
            )
            .order(
                'created_at',
                {
                    ascending: true
                }
            );

    if (error) {
        console.error(
            'Could not load receiving photos:',
            error
        );

        return [];
    }

    return data || [];
}
async function getReceivingPhotoSignedUrl(
    storagePath
) {

    const {
        data,
        error
    } =
        await supabaseClient
            .storage
            .from(
                'vehicle-receiving-photos'
            )
            .createSignedUrl(
                storagePath,
                300
            );

    if (error) {
        throw error;
    }

    return data?.signedUrl || '';
}
function calculateProcessAge(startedAt) {

  if (!startedAt) return '-';

  const started =
    new Date(startedAt);

  const now =
    new Date();

  const difference =
    now - started;

  const days =
    Math.floor(
      difference /
      (1000 * 60 * 60 * 24)
    );

  if (days <= 0) {
    return 'Today';
  }

  if (days === 1) {
    return '1 day';
  }

  return `${days} days`;
}
function calculateStepElapsedHours(startedAt) {

    if (!startedAt) {
        return 0;
    }

    const started =
        new Date(startedAt);

    const now =
        new Date();

    return Math.max(
        0,
        (now - started) /
        (1000 * 60 * 60)
    );
}


function getStepSlaStatus(caseRecord) {

    const elapsedHours =
        calculateStepElapsedHours(
            caseRecord.current_step_started_at
        );

    const targetHours =
        Number(
            caseRecord.current_step_target_hours || 0
        );

    if (!targetHours) {
        return {
            status: 'No Target',
            elapsedHours,
            targetHours,
            percentage: 0
        };
    }

    const percentage =
        (elapsedHours / targetHours) * 100;

    if (percentage > 100) {
        return {
            status: 'Overdue',
            elapsedHours,
            targetHours,
            percentage
        };
    }

    if (percentage >= 75) {
        return {
            status: 'Due Soon',
            elapsedHours,
            targetHours,
            percentage
        };
    }

    return {
        status: 'On Track',
        elapsedHours,
        targetHours,
        percentage
    };
}

function getPhaseLabel(phase) {

  switch (Number(phase)) {

    case 1:
      return 'Receiving';

    case 2:
      return 'Estimate / OEM / Stock';

    case 3:
      return 'PDI / Repairs / Paint';

    case 4:
      return 'Sales Sign-Off';

    default:
      return 'Unknown';
  }
}


function getResponsibleForCurrentStep(caseRecord) {

  return (
    caseRecord.current_step_responsible ||
    '-'
  );
}


/* =========================================================
   LOAD PDI CASES
========================================================= */
async function loadPdiStepTemplates() {

    const {
        data,
        error
    } =
        await supabaseClient
            .from('pdi_step_templates')
            .select(`
                step_no,
                phase_no,
                activity,
                responsible_role,
                target_hours
            `)
            .order('step_no');

    if (error) {
        console.error(
            'Could not load PDI step templates:',
            error
        );

        pdiStepTemplates = [];
        return;
    }

    pdiStepTemplates = data || [];

    console.log(
        'PDI step templates loaded:',
        pdiStepTemplates
    );
}

function isSalesPersonOnly() {
    if (!pdiUserProfile) {
        return false;
    }

    let roles = pdiUserProfile.roles || [];

    // Supabase may return roles as a JSON string
    if (typeof roles === 'string') {
        try {
            roles = JSON.parse(roles);
        } catch (error) {
            roles = roles
                .replace(/[\[\]"]/g, '')
                .split(',')
                .map(role => role.trim());
        }
    }

    if (!Array.isArray(roles)) {
        roles = [roles];
    }

    const normalisedRoles = roles.map(
        role => String(role).trim().toLowerCase()
    );

    return (
        normalisedRoles.includes('sales person') &&
        !normalisedRoles.includes('admin manager') &&
        !normalisedRoles.includes('pdi admin') &&
        !normalisedRoles.includes('pdi controller')
    );
}

async function loadPdiCases() {

    if (!pdiSession) {

        console.warn(
            'PDI cases not loaded because no user is signed in.'
        );

        return;
    }

    await loadPdiStepTemplates();

    const {
        data,
        error
  } =
    await supabaseClient
      .from('pdi_cases')
      .select(`
        id,
        receiving_no,
        stock_no,
        vin,
        make,
        model,
        oem_supplier,
order_status,
order_reference,
oem_eta,
planning_body_days,
planning_fitments,
planning_completion_date,
stock_classification,
allocated_customer,
allocated_salesperson_id,
allocated_salesperson_name,
current_location,
sales_priority_sequence,
tradeback_option,
floorplan_provider,
vehicle_range,
ordered_at,
received_at,
        workflow_status,
        current_phase,
        current_step,
        current_step_started_at,
        started_at,
        pdi_started_at,
        updated_at,
        completed_at,
        system_expected_completion_date,
expected_completion_date,
expected_completion_override_reason
      `)
      .order(
        'started_at',
        {
          ascending: false
        }
      );


  if (error) {

    console.error(
      'Could not load PDI cases:',
      error
    );

    return;
  }


  pdiCases =
    data || [];

  if (typeof window.eltOpsRefresh === 'function') {
    window.eltOpsRefresh();
  }

  await attachCurrentStepDetails();
  await attachBodybuilderDispatchStatus();


  renderPdiDashboard();
initialisePreArrivalOrderForm();
  renderPdiVehicleTable();

  renderPdiArchive();
await renderMyPdiActions();
initialisePdiGlobalSearch();
}


/* =========================================================
   LOAD CURRENT STEP DETAILS
========================================================= */

async function attachBodybuilderDispatchStatus() {
  const ids = pdiCases.map(item => item.id);
  const dispatched = new Set();
  for (let i=0;i<ids.length;i+=100) {
    const {data,error}=await supabaseClient.from('pdi_bodybuilder_visits')
      .select('pdi_case_id').in('pdi_case_id',ids.slice(i,i+100))
      .eq('status','At Bodybuilder').is('returned_at',null);
    if(error){console.error('Bodybuilder dashboard lookup failed:',error);return;}
    for(const visit of data||[]) dispatched.add(String(visit.pdi_case_id));
  }
  for(const item of pdiCases) item.at_bodybuilder=dispatched.has(String(item.id));
}

async function attachCurrentStepDetails() {

  if (!pdiCases.length) {
    return;
  }


  const caseIds =
    pdiCases.map(
      item => item.id
    );


let data = [];
let error = null;

const pageSize = 1000;
let from = 0;

while (true) {
    const {
        data: pageData,
        error: pageError
    } =
        await supabaseClient
            .from('pdi_case_steps')
            .select(`
                pdi_case_id,
                step_no,
                activity,
                responsible_role,
                step_status
            `)
            .in(
                'pdi_case_id',
                caseIds
            )
            .order(
                'id',
                { ascending: true }
            )
            .range(
                from,
                from + pageSize - 1
            );

    if (pageError) {
        error = pageError;
        break;
    }

    data.push(
        ...(pageData || [])
    );

    if (
        !pageData ||
        pageData.length < pageSize
    ) {
        break;
    }

    from += pageSize;
}


  if (error) {

    console.error(
      'Could not load PDI step details:',
      error
    );

    return;
  }


  const steps =
    data || [];


  pdiCases.forEach(
    caseRecord => {

      const currentStep =
    steps.find(
        step =>
            Number(step.pdi_case_id) ===
            Number(caseRecord.id) &&
            Number(step.step_no) ===
            Number(caseRecord.current_step)
    );

const currentTemplate =
    pdiStepTemplates.find(
        template =>
            Number(template.step_no) ===
            Number(caseRecord.current_step)
    );

caseRecord.sequence_step_22_completed = steps.some(step => Number(step.pdi_case_id) === Number(caseRecord.id) && Number(step.step_no) === 22 && step.step_status === 'Completed');

caseRecord.current_step_target_hours =
    Number(currentTemplate?.target_hours || 0);

      caseRecord.current_step_activity =
        currentStep?.activity || '-';


      caseRecord.current_step_responsible =
        currentStep?.responsible_role || '-';


      caseRecord.current_step_status =
        currentStep?.step_status || '-';
    }
  );
}


/* =========================================================
   GLOBAL PDI SEARCH
========================================================= */

function initialisePdiGlobalSearch() {

  const input =
    document.getElementById('pdiGlobalSearch');

  const results =
    document.getElementById('pdiGlobalSearchResults');

  if (!input || !results || input.dataset.bound === 'true') {
    return;
  }

  input.dataset.bound = 'true';

  const closeResults = () => {
    results.classList.add('hidden');
    results.innerHTML = '';
  };

  input.addEventListener('input', () => {

    const query =
      input.value.trim().toLowerCase();

    if (!query) {
      closeResults();
      return;
    }

    const matches =
      (pdiCases || [])
        .filter(item => {
          const haystack = [
            item.vin,
            item.stock_no,
            item.receiving_no
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

          return haystack.includes(query);
        })
        .slice(0, 20);

    if (!matches.length) {
      results.innerHTML =
        '<div class="pdi-global-search-empty">No matching PDI vehicle found.</div>';
      results.classList.remove('hidden');
      return;
    }

    results.innerHTML =
      matches.map(item => {
        const vehicle =
          [item.make, item.model]
            .filter(Boolean)
            .join(' ') || '-';

        return `
          <button
            type="button"
            class="pdi-global-search-result"
            data-case-id="${item.id}"
          >
            <strong>${escapePdiHtml(item.vin || 'VIN not captured')}</strong>
            <span>${escapePdiHtml(item.stock_no || 'No stock no.')} · ${escapePdiHtml(vehicle)}</span>
            <span>${escapePdiHtml(item.receiving_no || 'Not yet received')} · ${escapePdiHtml(item.workflow_status || item.order_status || '-')}</span>
          </button>
        `;
      }).join('');

    results.classList.remove('hidden');
  });

  results.addEventListener('click', event => {
    const button =
      event.target.closest('.pdi-global-search-result');

    if (!button) return;

    const caseId =
      Number(button.dataset.caseId);

    closeResults();
    input.value = '';

    if (caseId && typeof openPdiWorkflow === 'function') {
      openPdiWorkflow(caseId);

      document
        .getElementById('workflowSection')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
    }
  });

  document.addEventListener('click', event => {
    if (
      !results.contains(event.target) &&
      event.target !== input
    ) {
      closeResults();
    }
  });
}

/* =========================================================
   DASHBOARD METRICS
========================================================= */

function initialisePreArrivalOrderForm() {

    const saveButton =
        document.getElementById(
            'savePreArrivalOrderBtn'
        );

    if (!saveButton) {
        return;
    }
if (!saveButton) {
    return;
}
   const userRoles =
    (pdiUserProfile?.roles || [])
        .map(
            role =>
                String(role)
                    .toLowerCase()
                    .trim()
        );

const canLoadPreArrival =
    pdiUserProfile?.is_active === true &&
    (
        pdiUserProfile?.is_admin === true ||
        userRoles.includes('sales admin')
    );

const preArrivalForm =
    document.querySelector(
        '#preArrivalOrderSection .prearrival-form-grid'
    );

const preArrivalActions =
    document.querySelector(
        '#preArrivalOrderSection .form-actions'
    );
if (preArrivalForm) {
    preArrivalForm.style.display = '';
}

if (preArrivalActions) {
    preArrivalActions.style.display = '';
}
if (!canLoadPreArrival) {

    if (preArrivalForm) {
        preArrivalForm.style.display = 'none';
    }

    if (preArrivalActions) {
        preArrivalActions.style.display = 'none';
    }

    return;
} 
    saveButton.onclick =
        async function () {

            const supplier =
                document
                    .getElementById(
                        'preArrivalSupplier'
                    )
                    ?.value
                    .trim();

            const make =
                document
                    .getElementById(
                        'preArrivalMake'
                    )
                    ?.value
                    .trim();

            const model =
                document
                    .getElementById(
                        'preArrivalModel'
                    )
                    ?.value
                    .trim();

            const vin =
                document
                    .getElementById(
                        'preArrivalVin'
                    )
                    ?.value
                    .trim();
                   const stockNo =
    document
        .getElementById(
            'preArrivalStockNo'
        )
        ?.value
        .trim() || '';

const salespersonSelect =
    document.getElementById(
        'preArrivalSalesperson'
    );

const allocatedSalespersonRaw =
    salespersonSelect?.value || '';

const allocatedSalespersonId =
    allocatedSalespersonRaw === '__house_deals__'
        ? ''
        : allocatedSalespersonRaw;

const allocatedSalespersonName =
    allocatedSalespersonRaw
        ? salespersonSelect
            ?.options[
                salespersonSelect.selectedIndex
            ]
            ?.text
            ?.trim() || ''
        : ''; 

            const orderReference =
                document
                    .getElementById(
                        'preArrivalOrderReference'
                    )
                    ?.value
                    .trim();

            const eta =
                document
                    .getElementById(
                        'preArrivalEta'
                    )
                    ?.value;

            const classification =
                document
                    .getElementById(
                        'preArrivalClassification'
                    )
                    ?.value;
const allocatedCustomer =
    document
        .getElementById('preArrivalCustomer')
        ?.value.trim() || '';
          

            const message =
                document.getElementById(
                    'preArrivalOrderMessage'
                );

            if (
                !supplier ||
                !make ||
                !model ||
                !eta ||
                !classification
            ) {

                alert(
                    'Please complete OEM / Supplier, Make, Model, ETA and Stock Classification.'
                );

                return;
            }

              if (classification === 'Allocated' && !allocatedCustomer) {
    alert('Please enter the Customer Name for this allocated vehicle.');

    document
        .getElementById('preArrivalCustomer')
        ?.focus();

    return;
}
            const tradebackOption = document.getElementById('preArrivalTradeback')?.value;
            const floorplanProvider = document.getElementById('preArrivalFloorplan')?.value;
            const vehicleRange = document.getElementById('preArrivalRange')?.value;
            if (!tradebackOption || !floorplanProvider || !vehicleRange) {
                alert('Please select Tradeback, Floorplan and Vehicle Range before saving this OEM order.');
                return;
            }
            const bodyDays=Number(document.getElementById('eltOrderBodyDays')?.value||0);
            const fitments=document.getElementById('eltOrderFitments')?.value;
            if(!Number.isInteger(bodyDays)||bodyDays<0||bodyDays>365||!['yes','no'].includes(fitments)){alert('Confirm bodybuilder working days and non-body fitments.');return;}
            saveButton.disabled = true;
            saveButton.textContent =
                'Saving Order...';

            try {

                const now =
                    new Date().toISOString();

                const {
                    data: newCase,
                    error
                } =
                    await supabaseClient
                        .from('pdi_cases')
                        .insert({
                            ...(window.eltSelectedSalesRequest ? {sales_request_id:window.eltSelectedSalesRequest} : {}),
                            receiving_no:
                                null,

                           stock_no:
    stockNo || null,

vin:
    vin || null,

allocated_salesperson_id:
    allocatedSalespersonId || null,

allocated_salesperson_name:
    allocatedSalespersonName || null,

                            oem_supplier:
                                supplier,  

                            make:
                                make,

                            model:
                                model,

                            workflow_status:
                                'Awaiting Arrival',

                            current_phase:
                                0,

                            current_step:
                                0,

                            started_at:
                                now,

                            updated_at:
                                now,

                            order_status:
                                'Awaiting Arrival',

                            order_reference:
                                orderReference || null,

                            oem_eta:
                                eta,
                            planning_body_days:bodyDays,
                            planning_fitments:fitments==='yes',

                           stock_classification:
    classification,

allocated_customer:
    classification === 'Allocated'
        ? allocatedCustomer
        : null,
 allocated_salesperson_id:
    allocatedSalespersonId || null,

allocated_salesperson_name:
    allocatedSalespersonName || null,

tradeback_option: tradebackOption,
floorplan_provider: floorplanProvider,
vehicle_range: vehicleRange,
ordered_at:
    now 
                        })
                        .select()
                        .single();

                if (error) {
                    throw error;
                }

                document.getElementById('eltOrderBodyDays').value='0';
                document.getElementById('eltOrderFitments').value='';
                window.eltClearSalesRequest?.();
                if (message) {
                    message.textContent =
                        'OEM order added successfully.';
                }

                document
                    .getElementById(
                        'preArrivalSupplier'
                    ).value = '';

                document
                    .getElementById(
                        'preArrivalMake'
                    ).value = '';

                document
                    .getElementById(
                        'preArrivalModel'
                    ).value = '';

                window.eltSetVehicleMakeModel?.preArrivalMake?.('', '');

                document
                    .getElementById(
                        'preArrivalVin'
                    ).value = '';

                document
                    .getElementById(
                        'preArrivalOrderReference'
                    ).value = '';

                document
                    .getElementById(
                        'preArrivalEta'
                    ).value = '';

                document
                    .getElementById(
                        'preArrivalClassification'
                    ).value = '';

             

                await loadPdiCases();

                renderPdiDashboard();

                console.log(
                    'Pre-arrival OEM order created:',
                    newCase
                );

            } catch (error) {

                console.error(
                    'Could not create OEM order:',
                    error
                );

                alert(
                    'The OEM order could not be saved. Please check the browser console.'
                );

            } finally {

                saveButton.disabled =
                    false;

                saveButton.textContent =
                    'Add OEM Order';
            }
        };
}


  const activeCases =
    pdiCases.filter(
      item =>
        item.workflow_status !==
        'Completed'
    );


  const awaitingPdi =
    activeCases.filter(
      item =>
        Number(
          item.current_step
        ) >= 20 &&
        Number(
          item.current_step
        ) <= 22
    );


  const awaitingPaint =
    activeCases.filter(
      item =>
        Number(
          item.current_step
        ) >= 29 &&
        Number(
          item.current_step
        ) <= 31
    );


  const salesSignoff =
    activeCases.filter(
      item =>
        Number(
          item.current_step
        ) >= 33 &&
        Number(
          item.current_step
        ) <= 37
    );


  const readyCollection =
    activeCases.filter(
      item =>
        Number(
          item.current_step
        ) >= 38
    );


  document
    .getElementById(
      'metricInProgress'
    )
    .textContent =
      activeCases.length;


  document
    .getElementById(
      'metricAwaitingPdi'
    )
    .textContent =
      awaitingPdi.length;


  document
    .getElementById(
      'metricAwaitingPaint'
    )
    .textContent =
      awaitingPaint.length;


  document
    .getElementById(
      'metricSalesSignoff'
    )
    .textContent =
      salesSignoff.length;


  document
    .getElementById(
      'metricReadyCollection'
    )
    .textContent =
      readyCollection.length;
renderAwaitingArrivalTable();
const highPriorityCount =
    activeCases.filter(
        item =>
            item.stock_classification === 'Sold'
    ).length;

const mediumPriorityCount =
    activeCases.filter(
        item =>
            item.stock_classification === 'Allocated'
    ).length;

const lowPriorityCount =
    activeCases.filter(
        item =>
            (
                item.stock_classification ||
                'Stock'
            ) === 'Stock' || item.stock_classification === 'Consignment Stock'
    ).length;


document
    .getElementById(
        'metricPriorityHigh'
    )
    .textContent =
        highPriorityCount;

document
    .getElementById(
        'metricPriorityMedium'
    )
    .textContent =
        mediumPriorityCount;

document
    .getElementById(
        'metricPriorityLow'
    )
    .textContent =
        lowPriorityCount;

function renderAwaitingArrivalTable() {

    const tableBody =
        document.getElementById(
            'awaitingArrivalTableBody'
        );

    if (!tableBody) {
        return;
    }

    const priorityOrder = {
        Sold: 1,
        Allocated: 2,
        Stock: 3
    };

   const awaitingArrival =
    pdiCases
        .filter(
            item =>
                (item.order_status === 'Awaiting Arrival' || item.workflow_status === 'Awaiting Arrival') && !item.received_at && !item.receiving_no
        )
            .sort(
                (a, b) => {

                    const priorityA =
                        priorityOrder[
                            a.stock_classification
                        ] || 99;

                    const priorityB =
                        priorityOrder[
                            b.stock_classification
                        ] || 99;

                    if (
                        priorityA !==
                        priorityB
                    ) {
                        return (
                            priorityA -
                            priorityB
                        );
                    }

                    const etaA =
                        a.oem_eta
                            ? new Date(
                                `${a.oem_eta}T00:00:00`
                            )
                            : new Date(
                                '2999-12-31'
                            );

                    const etaB =
                        b.oem_eta
                            ? new Date(
                                `${b.oem_eta}T00:00:00`
                            )
                            : new Date(
                                '2999-12-31'
                            );

                    return etaA - etaB;
                }
            );

    if (!awaitingArrival.length) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="9">
                    No vehicles awaiting arrival.
                </td>
            </tr>
        `;

        return;
    }

    const today =
        new Date();

    today.setHours(
        0,
        0,
        0,
        0
    );

    tableBody.innerHTML =
        awaitingArrival
            .map(
                item => {
const classification =
                        item.stock_classification ||
                        '-';

                    let priorityLabel = '-';

                    if (
                        classification ===
                        'Sold'
                    ) {
                        priorityLabel =
                            '1 - HIGH';
                    }

                    if (
                        classification ===
                        'Allocated'
                    ) {
                        priorityLabel =
                            '2 - MEDIUM';
                    }

                    if (
                        classification ===
                        'Stock'
                    ) {
                        priorityLabel =
                            '3 - NORMAL';
                    }

                    let etaText = '-';
                    let etaStatus = '';

                    if (item.oem_eta) {

                        const etaDate =
                            new Date(
                                `${item.oem_eta}T00:00:00`
                            );

                        etaText =
                            etaDate
                                .toLocaleDateString(
                                    'en-ZA',
                                    {
                                        day:
                                            '2-digit',

                                        month:
                                            'short',

                                        year:
                                            'numeric'
                                    }
                                );

                        if (
                            etaDate <
                            today
                        ) {
                            etaStatus =
                                ' - OVERDUE';
                        }
                    }

                    const vehicle =
                        [
                            item.make,
                            item.model
                        ]
                            .filter(Boolean)
                            .join(' ') ||
                        '-';

                    return `
                        <tr>
                            <td>
                                <strong>
                                    ${priorityLabel}
                                </strong>
                            </td>

                            <td>
                                ${
                                    item.oem_supplier ||
                                    '-'
                                }
                            </td>

                            <td>
                                ${vehicle}
                            </td>

                            <td>
                                ${item.vin || '-'}
                            </td>
                            <td>
    ${item.stock_no || '-'}
</td>
                            <td>
                                ${
                                    item.order_reference ||
                                    '-'
                                }
                            </td>

                            <td>
                                ${etaText}${etaStatus}<div style="white-space:normal;margin-top:5px;font-weight:700">Est. completion: ${item.planning_completion_date || (item.oem_eta ? window.eltPlanningDate?.(item.oem_eta,5+(item.planning_body_days||0)+(item.planning_fitments?2:0)) : '-') || '-'}</div>
                            </td>

                            <td>
${
    classification === 'Sold'
        ? `<div><span class="pdi-badge pdi-badge-sold">Sold</span>${item.allocated_customer ? `<div style="margin-top:6px;font-size:12px;font-weight:600;">${item.allocated_customer}</div>` : ''}</div>`
        : classification === 'Allocated'
            ? `
                <div>
                    <span class="pdi-badge pdi-badge-priority-medium">
                        Allocated
                    </span>
                    ${
    item.allocated_salesperson_name
        ? `<div style="margin-top:6px; font-size:12px; font-weight:700;">
            Salesperson: ${item.allocated_salesperson_name}
           </div>`
        : `<div style="margin-top:6px; font-size:12px; font-weight:700;">
            Salesperson: Unallocated
           </div>`
}

${
    item.allocated_customer
        ? `<div style="margin-top:3px; font-size:12px; font-weight:600;">
            Customer: ${item.allocated_customer}
           </div>`
        : ''
}
                </div>
              `
            : classification === 'Stock' || classification === 'Consignment Stock'
                ? `<span class="pdi-badge pdi-badge-stock">${classification}</span>`
                : '-'
}
<div style="margin-top:5px;font-size:12px"><strong>Floorplan:</strong> ${item.floorplan_provider || 'Not set'} / ${item.vehicle_range || 'Not set'}<br><strong>Tradeback:</strong> ${item.tradeback_option || 'Not set'}</div>
</td>

                            <td>
    <span class="pdi-badge pdi-badge-awaiting">
        Awaiting Arrival
    </span>
</td>

              <td>
    <div class="prearrival-action-group">

        <button
            type="button"
            class="workflow-action-btn prearrival-stock-btn"
            data-case-id="${item.id}"
        >
            ${
                item.stock_no
                    ? 'Edit Stock No.'
                    : 'Allocate Stock No.'
            }
        </button>

     <button
    type="button"
    class="workflow-action-btn prearrival-classification-btn"
    data-case-id="${item.id}"
    data-classification="${classification}"
>
    Change
</button>

${pdiUserProfile?.is_active === true && pdiUserProfile?.is_admin === true ? `
    <button
        type="button"
        class="workflow-action-btn prearrival-edit-order-btn"
        data-case-id="${item.id}"
    >
        Edit Order
    </button>
    <button
        type="button"
        class="workflow-action-btn prearrival-historical-complete-btn"
        data-case-id="${item.id}"
    >
        Complete All
    </button>
    <button
        type="button"
        class="danger-button prearrival-delete-btn"
        data-case-id="${item.id}"
    >
        Delete
    </button>
` : ''}

    </div>
</td>              
          </tr>
`;
})
.join('');        

document.querySelectorAll('.prearrival-edit-order-btn').forEach(button => {
  button.onclick = async function () {
    if (pdiUserProfile?.is_admin !== true || pdiUserProfile?.is_active !== true) {
      alert('Administrator access required.'); return;
    }
    const item = pdiCases.find(x => Number(x.id) === Number(button.dataset.caseId));
    if (!item || item.received_at || item.order_status !== 'Awaiting Arrival') {
      alert('Only orders awaiting arrival can be edited here.'); return;
    }
    const ask = (label, value) => prompt(label, value ?? '');
    const supplier=ask('OEM / Supplier',item.oem_supplier); if(supplier===null)return;
    // Use the approved linked catalogue for waiting-order corrections.
    const chooseVehicle = () => new Promise(resolve => {
      const catalogue = window.ELT_VEHICLE_MODELS || {};
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px';
      const panel = document.createElement('div');
      panel.style.cssText = 'background:white;color:#172b45;border-radius:12px;padding:24px;max-width:460px;width:100%;box-shadow:0 12px 40px #0004';
      const title = document.createElement('h3'); title.textContent = 'Select approved vehicle make and model';
      const makeLabel = document.createElement('label'); makeLabel.textContent = 'Make';
      const makeSelect = document.createElement('select'); makeSelect.style.cssText = 'display:block;width:100%;padding:10px;margin:8px 0 18px';
      const modelLabel = document.createElement('label'); modelLabel.textContent = 'Model';
      const modelSelect = document.createElement('select'); modelSelect.style.cssText = makeSelect.style.cssText;
      const buttons = document.createElement('div'); buttons.style.cssText = 'display:flex;gap:12px;justify-content:flex-end;margin-top:20px';
      const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancel';
      const confirmSelection = document.createElement('button'); confirmSelection.type = 'button'; confirmSelection.textContent = 'Continue'; confirmSelection.className = 'primary';
      const add = (select,value,label) => select.add(new Option(label,value));
      const existingMake = String(item.make || '');
      const existingModel = String(item.model || '');
      add(makeSelect,'','Select make');
      Object.keys(catalogue).forEach(name => add(makeSelect,name,name));
      if (existingMake && !catalogue[existingMake]) add(makeSelect,existingMake,existingMake+' (existing)');
      const fillModels = (preserve = '') => {
        modelSelect.replaceChildren();
        add(modelSelect,'',makeSelect.value?'Select model':'Select make first');
        (catalogue[makeSelect.value] || []).forEach(name => add(modelSelect,name,name));
        if (preserve && !(catalogue[makeSelect.value] || []).includes(preserve)) add(modelSelect,preserve,preserve+' (existing)');
        modelSelect.disabled = !makeSelect.value;
        modelSelect.value = preserve || '';
      };
      makeSelect.value = existingMake;
      fillModels(existingModel);
      makeSelect.addEventListener('change',() => fillModels());
      const close = result => { overlay.remove(); resolve(result); };
      cancel.addEventListener('click',() => close(null));
      confirmSelection.addEventListener('click',() => {
        if (!makeSelect.value || !modelSelect.value) { alert('Select a make and model.'); return; }
        close({make:makeSelect.value,model:modelSelect.value});
      });
      buttons.append(cancel,confirmSelection);
      panel.append(title,makeLabel,makeSelect,modelLabel,modelSelect,buttons);
      overlay.append(panel); document.body.append(overlay);
      makeSelect.focus();
    });
    const vehicleSelection = await chooseVehicle();
    if (!vehicleSelection) return;
    const {make,model} = vehicleSelection;
    const vin=ask('VIN',item.vin);if(vin===null)return;
    const stock=ask('Stock Number',item.stock_no);if(stock===null)return;
    const ref=ask('Order / PO Reference',item.order_reference);if(ref===null)return;
    const eta=ask('OEM ETA (YYYY-MM-DD; blank to clear)',item.oem_eta);if(eta===null)return;
    const bodyDaysRaw=ask('Bodybuilder working days (0 if none)',item.planning_body_days||0);if(bodyDaysRaw===null)return;
    const bodyDays=Number(bodyDaysRaw);if(!bodyDaysRaw.trim()||!Number.isInteger(bodyDays)||bodyDays<0||bodyDays>365){alert('Enter bodybuilder days from 0 to 365.');return;}
    const fitmentsRaw=ask('Non-body fitments required? Type YES or NO',item.planning_fitments?'YES':'NO');if(fitmentsRaw===null)return;
    if(!/^(yes|no)$/i.test(fitmentsRaw.trim())){alert('Enter YES or NO.');return;}
    const cleanVin=vin.trim().toUpperCase().replace(/\\s+/g,'');
    if(!supplier.trim()||!make.trim()||!model.trim()||!cleanVin){
      alert('Supplier, make, model and VIN are required.');return;
    }
    if(eta.trim() && !/^\\d{4}-\\d{2}-\\d{2}$/.test(eta.trim())){
      alert('ETA must be YYYY-MM-DD.');return;
    }
    if(pdiCases.some(x=>Number(x.id)!==Number(item.id)&&String(x.vin||'').toUpperCase().replace(/\\s+/g,'')===cleanVin)){
      alert('This VIN already exists in PDI.');return;
    }
    if(!confirm('Save these corrections to Waiting Order '+cleanVin+'?'))return;
    try {
      button.disabled=true;
      const {error}=await supabaseClient.from('pdi_cases').update({
        oem_supplier:supplier.trim(),make:make.trim(),model:model.trim(),
        vin:cleanVin,stock_no:stock.trim()||null,order_reference:ref.trim()||null,
        oem_eta:eta.trim()||null,planning_body_days:bodyDays,planning_fitments:fitmentsRaw.trim().toLowerCase()==='yes',updated_at:new Date().toISOString()
      }).eq('id',item.id).eq('order_status','Awaiting Arrival');
      if(error)throw error;
      await loadPdiCases();renderPdiDashboard();
      alert('Waiting Order updated successfully.');
    } catch(error){console.error('Edit Order failed',error);alert(error.message||'Could not update order.');}
    finally{button.disabled=false;}
  };
});

document
    .querySelectorAll('.prearrival-delete-btn')
    .forEach(button => {
        button.onclick = async function () {
            if (pdiUserProfile?.is_active !== true || pdiUserProfile?.is_admin !== true) {
                alert('Administrator access is required.');
                return;
            }

            const caseId = Number(this.dataset.caseId);
            const selectedCase = pdiCases.find(item => Number(item.id) === caseId);
            if (!selectedCase) return;

            const label = [selectedCase.stock_no, selectedCase.vin].filter(Boolean).join(' · ');
            if (!confirm(
                'DELETE AWAITING-ARRIVAL VEHICLE?\n\n' +
                (label || 'Selected vehicle') +
                '\n\nThis permanently deletes the PDI order record. This cannot be undone.\n\nContinue?'
            )) return;

            const reason = prompt('Enter the reason for permanently deleting this vehicle:');
            if (!reason?.trim()) return;
            try {
                this.disabled = true;
                const { error } = await supabaseClient
                    .rpc('admin_delete_pdi_vehicle', { p_case_id: caseId, p_reason: reason.trim() });
                if (error) throw error;
                await loadPdiCases();
                renderPdiDashboard();
                alert('Awaiting-arrival vehicle deleted successfully.');
            } catch (error) {
                console.error('Could not delete awaiting-arrival vehicle:', error);
                alert(error.message || 'The vehicle could not be deleted.');
                this.disabled = false;
            }
        };
    });

document
    .querySelectorAll('.prearrival-historical-complete-btn')
    .forEach(button => {
        button.onclick = async function () {
            if (pdiUserProfile?.is_active !== true || pdiUserProfile?.is_admin !== true) {
                alert('Administrator access is required.');
                return;
            }

            const caseId = Number(this.dataset.caseId);
            const selectedCase = pdiCases.find(item => Number(item.id) === caseId);
            if (!selectedCase) return;

            const label = [selectedCase.stock_no, selectedCase.vin].filter(Boolean).join(' · ');
            if (!confirm(
                'ADMINISTRATIVE HISTORICAL CLOSE-OUT\n\n' +
                (label || 'Selected vehicle') +
                '\n\nThis vehicle is still listed as Awaiting Arrival, but will be treated as historically delivered and closed out. No delivery or warranty evidence will be fabricated.\n\nContinue?'
            )) return;

            try {
                this.disabled = true;
                this.textContent = 'Completing...';

                const reason = prompt('Enter the reason for historical close-out:');
                if (!reason?.trim()) { this.disabled=false; this.textContent='Complete All'; return; }
                const { error: closeError } = await supabaseClient.rpc('admin_close_historical_pdi', { p_case_id: caseId, p_reason: reason.trim() });
                if (closeError) throw closeError;

                await loadPdiCases();
                renderPdiDashboard();
                alert('Historical vehicle closed successfully.');
            } catch (error) {
                console.error('Could not close awaiting-arrival historical vehicle:', error);
                alert(
                    'Historical close-out stopped. ' +
                    (error?.message || 'Please check the browser console.')
                );
                this.disabled = false;
                this.textContent = 'Complete All';
            }
        };
    });

document
    .querySelectorAll(
        '.prearrival-classification-btn'
    )
    .forEach(button => {

        button.onclick =
            async function () {

                const caseId =
                    Number(
                        button.dataset.caseId
                    );

                const selectedCase =
                    pdiCases.find(
                        item =>
                            Number(item.id) === caseId
                    );

                if (!selectedCase) {
                    alert(
                        'The vehicle record could not be found.'
                    );
                    return;
                }

              

              const currentClassification =
    selectedCase.stock_classification ||
    'Stock';

const classificationModal =
    document.getElementById(
        'classificationModal'
    );

const currentClassificationDisplay =
    document.getElementById(
        'currentClassificationDisplay'
    );

const classificationSelect =
    document.getElementById(
        'classificationSelect'
    );

const saveClassificationButton =
    document.getElementById(
        'saveClassificationButton'
    );

const cancelClassificationButton =
    document.getElementById(
        'cancelClassificationButton'
    );

const closeClassificationModalButton =
    document.getElementById(
        'closeClassificationModalButton'
    );

if (
    !classificationModal ||
    !currentClassificationDisplay ||
    !classificationSelect ||
    !saveClassificationButton
) {
    alert(
        'Classification modal could not be loaded.'
    );
    return;
}

currentClassificationDisplay.textContent =
    currentClassification;

classificationSelect.value =
    currentClassification;

classificationModal.classList.remove(
    'hidden'
);

const closeClassificationModal = () => {
    classificationModal.classList.add(
        'hidden'
    );
};

cancelClassificationButton.onclick =
    closeClassificationModal;

closeClassificationModalButton.onclick =
    closeClassificationModal;

saveClassificationButton.onclick =
    async () => {

        const newClassification =
            classificationSelect.value;

        if (!newClassification) {
            alert(
                'Please select a classification.'
            );
            return;
        }

        if (
            newClassification ===
            currentClassification
        ) {
            alert(
                `This vehicle is already classified as ${newClassification}.`
            );
            return;
        }

                try {

                    const {
                        error
                    } =
                        await supabaseClient
                            .from(
                                'pdi_cases'
                            )
                            .update({
                                stock_classification:
                                    newClassification
                            })
                            .eq(
                                'id',
                                selectedCase.id
                            );

                    if (error) {
                        throw error;
                    }

                    await loadPdiCases();

                    renderPdiDashboard();

                    alert(
                        `Classification updated to ${newClassification}.`
                    );

                } catch (error) {

                    console.error(
                        'Could not update stock classification:',
                        error
                    );

                    alert(
                        'The stock classification could not be updated.'
                    );
        }
};

};
});        

    document
    .querySelectorAll(
        '.prearrival-stock-btn'
    )
    .forEach(button => {
button.onclick = async function () {
const caseId =
    Number(this.dataset.caseId);

const selectedCase =
    pdiCases.find(
        item =>
            Number(item.id) === caseId
    );
    if (!selectedCase) {
    alert(
        'The vehicle record could not be found.'
    );
    return;
}
const stockNo =
    prompt(
        'Enter the ELT Stock Number:',
        selectedCase.stock_no || ''
    );

if (stockNo === null) {
    return;
}
const cleanedStockNo =
    stockNo.trim();

if (!cleanedStockNo) {
    alert(
        'Please enter a valid Stock Number.'
    );
    return;
}
if (!cleanedStockNo) {
    alert(
        'Please enter a valid Stock Number.'
    );
    return;
}
try {

    const { error } =
        await supabaseClient
            .from('pdi_cases')
            .update({
                stock_no: cleanedStockNo,
                updated_at: new Date().toISOString()
            })
            .eq(
                'id',
                selectedCase.id
            );

    if (error) {
        throw error;
    }
selectedCase.stock_no =
    cleanedStockNo;

await loadPdiCases();

renderPdiDashboard();

alert(
    'Stock Number allocated successfully.'
);
} catch (error) {

    console.error(
        'Could not allocate Stock Number:',
        error
    );

    alert(
        'The Stock Number could not be saved. Please check the browser console.'
    );

    return;
}
};
    });
}
document
    .querySelectorAll(
        '.prearrival-classification-btn'
    )
    .forEach(button => {

        button.onclick =
            async function () {

                const caseId =
                    Number(
                        button.dataset.caseId
                    );

                const selectedCase =
                    pdiCases.find(
                        item =>
                            Number(item.id) === caseId
                    );

                if (!selectedCase) {
                    alert(
                        'The vehicle record could not be found.'
                    );
                    return;
                }

                const currentClassification =
                    selectedCase.stock_classification ||
                    'Stock';

                const enteredValue =
                    prompt(
                        'Enter the new classification:\n\nStock\nConsignment Stock\nAllocated\nSold',
                        currentClassification
                    );

                if (enteredValue === null) {
                    return;
                }

                const cleanedValue =
                    enteredValue
                        .trim()
                        .toLowerCase();

                const classificationMap = {
                    stock: 'Stock',
                    'consignment stock': 'Consignment Stock',
                    allocated: 'Allocated',
                    sold: 'Sold'
                };

                const newClassification =
                    classificationMap[
                        cleanedValue
                    ];

                if (!newClassification) {
                    alert(
                        'Please enter Stock, Consignment Stock, Allocated or Sold.'
                    );
                    return;
                }

               if (
    newClassification === currentClassification &&
    newClassification !== 'Allocated'
) {
    alert(
        `The vehicle is already classified as ${newClassification}.`
    );
    return;
}
let allocatedCustomer = selectedCase.allocated_customer || null;
alert(`DEBUG: new classification = "${newClassification}"`);
if (newClassification === 'Allocated') {
    const enteredCustomer = prompt(
        'Enter the customer name this vehicle is allocated to:',
        allocatedCustomer || ''
    );

    if (enteredCustomer === null) {
        return;
    }

    allocatedCustomer = enteredCustomer.trim();

    if (!allocatedCustomer) {
        alert('Customer Name is required when a vehicle is Allocated.');
        return;
    }
}
                try {

                    const {
                        error
                    } =
                        await supabaseClient
                            .from(
                                'pdi_cases'
                            )
                            .update({
    stock_classification: newClassification,
    allocated_customer:
        newClassification === 'Allocated'
            ? allocatedCustomer
            : selectedCase.allocated_customer || null
})
                            .eq(
                                'id',
                                selectedCase.id
                            );

                    if (error) {
                        throw error;
                    }

                    await loadPdiCases();

                    renderPdiDashboard();

                    const priorityMap = {
                        Stock: 'LOW',
                        Allocated: 'MEDIUM',
                        Sold: 'HIGH'
                    };

                    alert(
                        `Classification updated to ${newClassification}.\nPriority is now ${priorityMap[newClassification]}.`
                    );

                } catch (error) {

                    console.error(
                        'Could not update stock classification:',
                        error
                    );

                    alert(
                        'The stock classification could not be updated. Please check the browser console.'
                    );
                }
            };
    });


/* =========================================================
   ACTIVE VEHICLE TABLE
========================================================= */

function renderPdiVehicleTable() {

  const tableBody =
    document.getElementById(
      'pdiVehicleTableBody'
    );


  if (!tableBody) return;


  const searchValue =
    (
      document.getElementById(
        'pdiSearch'
      )?.value || ''
    )
      .trim()
      .toLowerCase();


  const phaseFilter =
    document.getElementById(
      'pdiPhaseFilter'
    )?.value || 'all';


  const filteredCases =
    pdiCases.filter(
      item => {

        if (
          ['Completed','Archived','Deleted'].includes(item.workflow_status) ||
          ((item.order_status === 'Awaiting Arrival' || item.workflow_status === 'Awaiting Arrival') && !item.received_at && !item.receiving_no)
        ) {

          return false;
        }


        const searchText =
          [
            item.receiving_no,
            item.stock_no,
            item.vin,
            item.make,
            item.model
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();


        const matchesSearch =
          !searchValue ||
          searchText.includes(
            searchValue
          );


        const matchesPhase =
          phaseFilter === 'all' ||
          (phaseFilter === 'bodybuilder' ? item.at_bodybuilder === true :
            item.at_bodybuilder !== true && String(item.current_phase) === String(phaseFilter));


        return (
          matchesSearch &&
          matchesPhase
        );
      }
    );


  if (!filteredCases.length) {

    tableBody.innerHTML = `
      <tr>
        <td
          colspan="10"
          class="empty-table"
        >
          No active PDI vehicles found.
        </td>
      </tr>
    `;

    return;
  }


  tableBody.innerHTML =
    filteredCases
      .map(
        item => {

          const vehicle =
            [
              item.make,
              item.model
            ]
              .filter(Boolean)
              .join(' ') ||
            '-';


          const age =
            calculateProcessAge(
              item.started_at
            );
const sla =
    getStepSlaStatus(item);
const classification =
    item.stock_classification ||
    'Stock';

const priority =
    item.commercial_priority ||
    (
        classification === 'Sold'
            ? 'High'
            : classification === 'Allocated'
                ? 'Medium'
                : 'Low'
    );
          return `
            <tr>

              <td>
                ${item.stock_no || '-'}
              </td>

              <td>
                ${vehicle}
              </td>

              <td>
                ${item.vin || '-'}
              </td>
         <td>
${
    classification === 'Sold'
        ? `<div><span class="pdi-badge pdi-badge-sold">Sold</span>${item.allocated_customer ? `<div style="margin-top:6px;font-size:12px;font-weight:600;">${item.allocated_customer}</div>` : ''}</div>`
        : classification === 'Allocated'
            ? `
                <div>
                    <span class="pdi-badge pdi-badge-priority-medium">
                        Allocated
                    </span>
                    ${
                        item.allocated_customer
                            ? `<div style="margin-top:6px; font-size:12px; font-weight:600;">
                                ${item.allocated_customer}
                               </div>`
                            : ''
                    }
                </div>
              `
            : `<span class="pdi-badge pdi-badge-stock">${classification === 'Consignment Stock' ? 'Consignment Stock' : 'Stock'}</span>`
}
</td>   

<td>
    ${
        priority === 'High'
            ? '<span class="pdi-badge pdi-priority-high">High</span>'
            : priority === 'Medium'
                ? '<span class="pdi-badge pdi-priority-medium">Medium</span>'
                : '<span class="pdi-badge pdi-priority-low">Low</span>'
    }
</td>

<td>
    ${getPhaseLabel(
        item.current_phase
    )}
</td>
              <td>
                ${getPhaseLabel(
                  item.current_phase
                )}
              </td>

              <td>
                <strong>
                  Step ${item.current_step}
                </strong>
                <br>
                <span>
                  ${
                    item.current_step_activity ||
                    '-'
                  }
                </span>
              </td>

              <td>
                <div><strong>Salesperson:</strong> ${escapePdiHtml(item.allocated_salesperson_name || 'Unallocated')}</div>
                <div style="margin-top:4px;font-size:12px;opacity:.8"><strong>Step responsible:</strong> ${escapePdiHtml(getResponsibleForCurrentStep(item))}</div>
              </td>

              <td>
                ${age}
              </td>
<td>
    <span
        class="status-badge ${
            sla.status === 'Overdue'
                ? 'status-overdue'
                : sla.status === 'Due Soon'
                    ? 'status-pending'
                    : 'status-completed'
        }"
    >
        ${sla.status}
    </span>

    <br>

    <span>
        ${sla.elapsedHours.toFixed(1)}h
        /
        ${sla.targetHours || '-'}h
    </span>
</td>
              <td>
                <span
                  class="
                    status-badge
                    status-active
                  "
                >
                  ${
                    item.workflow_status ||
                    'In Progress'
                  }
                </span>
              </td>

              <td>

                <button
                  type="button"
                  class="action-button open-workflow-button"
                  data-case-id="${item.id}"
                >
                  Open
                </button>

              </td>

            </tr>
          `;
        }
      )
      .join('');


  document
    .querySelectorAll(
      '.open-workflow-button'
    )
    .forEach(
      button => {

        button.addEventListener(
          'click',
          () => {

            const caseId =
              Number(
                button.dataset.caseId
              );


            openPdiWorkflow(
              caseId
            );
          }
        );
      }
    );
}


/* =========================================================
   COMPLETED ARCHIVE
========================================================= */

function renderPdiArchive() {

  const tableBody =
    document.getElementById(
      'pdiArchiveTableBody'
    );


  if (!tableBody) return;


  const completedCases =
    pdiCases.filter(
      item =>
        item.workflow_status ===
        'Completed'
    );


  if (!completedCases.length) {

    tableBody.innerHTML = `
      <tr>
        <td
          colspan="7"
          class="empty-table"
        >
          No completed PDI cases yet.
        </td>
      </tr>
    `;

    return;
  }


  tableBody.innerHTML =
    completedCases
      .map(
        item => {

          const vehicle =
            [
              item.make,
              item.model
            ]
              .filter(Boolean)
              .join(' ') ||
            '-';


          const completedDate =
            item.completed_at
              ? new Date(
                  item.completed_at
                ).toLocaleDateString(
                  'en-ZA'
                )
              : '-';


          return `
            <tr>

              <td>
                ${item.stock_no || '-'}
              </td>

              <td>
                ${vehicle}
              </td>

              <td>
                ${item.vin || '-'}
              </td>

              <td>
                ${item.receiving_no || '-'}
              </td>

              <td>
                ${completedDate}
              </td>

              <td>
                ${
                  calculateProcessAge(
                    item.started_at
                  )
                }
              </td>

              <td>

               <button
    type="button"
    class="secondary-button view-pdi-archive-button"
    data-case-id="${item.id}"
>
    View
</button>

              </td>

            </tr>
          `;
        }
      )
      .join('');
}

document.addEventListener(
    'click',
    async event => {

        const button =
            event.target.closest(
                '.view-pdi-archive-button'
            );

        if (!button) {
            return;
        }

        const caseId =
            Number(
                button.dataset.caseId
            );

        if (!caseId) {
            return;
        }

        await openPdiWorkflow(caseId);
    }
);

/* =========================================================
   FILTER EVENTS
========================================================= */

document
  .getElementById(
    'pdiSearch'
  )
  ?.addEventListener(
    'input',
    renderPdiVehicleTable
  );


document
  .getElementById(
    'pdiPhaseFilter'
  )
  ?.addEventListener(
    'change',
    renderPdiVehicleTable
  );


/* =========================================================
   TEMPORARY WORKFLOW PLACEHOLDER
========================================================= */

async function openPdiWorkflow(caseId, options = {}) {

  console.log(
    'Open workflow requested for PDI case:',
    caseId
  );


  const selectedCase =
    pdiCases.find(
      item =>
        item.id === caseId
    );


  if (!selectedCase) {

    console.error(
      'PDI case not found:',
      caseId
    );

    return;
  }

  const deleteVehicleButton =
    document.getElementById(
        'deleteVehicleButton'
    );

if (deleteVehicleButton) {

    const isFullAdmin =
        Boolean(
            pdiUserProfile?.is_admin
        );
deleteVehicleButton.classList.toggle(
        'hidden',
        !isFullAdmin
    );

    deleteVehicleButton.onclick =
        async () => {

            if (!isFullAdmin) {
                return;
            }

            const vehicleName =
                [
                    selectedCase.make,
                    selectedCase.model
                ]
                    .filter(Boolean)
                    .join(' ') ||
                'Vehicle';

            const vin =
                selectedCase.vin ||
                '-';

            const confirmed =
                confirm(
                    `DELETE VEHICLE?\n\n` +
                    `${vehicleName}\n` +
                    `VIN: ${vin}\n\n` +
                    `This will permanently delete this vehicle and its related PDI workflow data.\n\n` +
                    `This action cannot be undone.\n\n` +
                    `Continue?`
                );

            if (!confirmed) {
                return;
            }

            const reason = prompt('Enter the reason for permanently deleting this vehicle:');
            if (!reason?.trim()) return;
            try {

                deleteVehicleButton.disabled =
                    true;

                deleteVehicleButton.textContent =
                    'Deleting...';

                const {
                    error
                } =
                    await supabaseClient
                        .rpc('admin_delete_pdi_vehicle', { p_case_id: selectedCase.id, p_reason: reason.trim() });

                if (error) {
                    throw error;
                }

                alert(
                    'Vehicle deleted successfully.'
                );

                document
                    .getElementById(
                        'workflowSection'
                    )
                    ?.classList
                    .add(
                        'hidden'
                    );

                await loadPdiCases();

                renderPdiDashboard();
                renderPdiVehicleTable();
                await renderMyPdiActions();

            } catch (error) {

                console.error(
                    'Could not delete vehicle:',
                    error
                );

                alert(
                    error.message || 'The vehicle could not be deleted. Please check the browser console.'
                );

            } finally {

                deleteVehicleButton.disabled =
                    false;

                deleteVehicleButton.textContent =
                    'Delete Vehicle';
            }
        };
}

if (
    Number(selectedCase.current_step) >= 22 &&
    !selectedCase.pdi_started_at
) {

    const pdiStartTime =
        new Date().toISOString();

    const {
        error: pdiStartError
    } =
        await supabaseClient
            .from('pdi_cases')
            .update({
                pdi_started_at:
                    pdiStartTime,
                updated_at:
                    pdiStartTime
            })
            .eq(
                'id',
                selectedCase.id
            );

    if (pdiStartError) {

        console.error(
            'Could not start PDI clock at Step 22:',
            pdiStartError
        );

    } else {

        selectedCase.pdi_started_at =
            pdiStartTime;

        console.log(
            'PDI clock started:',
            pdiStartTime
        );
    }
}

try {

    const {
        error: recalcError
    } =
        await supabaseClient
            .rpc(
                'recalculate_pdi_expected_completion',
                {
                    p_case_id:
                        selectedCase.id
                }
            );

    if (recalcError) {
        throw recalcError;
    }

    const {
        data: refreshedCase,
        error: refreshCaseError
    } =
        await supabaseClient
            .from(
                'pdi_cases'
            )
            .select(`
                system_expected_completion_date,
                expected_completion_date,
                expected_completion_override_reason
            `)
            .eq(
                'id',
                selectedCase.id
            )
            .single();

    if (refreshCaseError) {
        throw refreshCaseError;
    }

    if (refreshedCase) {

        selectedCase.system_expected_completion_date =
            refreshedCase.system_expected_completion_date;

        selectedCase.expected_completion_date =
            refreshedCase.expected_completion_date;

        selectedCase.expected_completion_override_reason =
            refreshedCase.expected_completion_override_reason;
    }

    console.log(
        'ETA recalculated:',
        {
            caseId:
                selectedCase.id,

            systemEta:
                selectedCase.system_expected_completion_date,

            currentEta:
                selectedCase.expected_completion_date
        }
    );

} catch (etaError) {

    console.error(
        'Could not recalculate PDI ETA:',
        etaError
    );
}


const receivingPhotos =
    await loadReceivingPhotos(
        selectedCase.receiving_no
    );
await renderWorkflowReceivingPhotos(
    receivingPhotos
);
initialiseBodybuilderPhase(
    selectedCase
);

  document
    .getElementById(
      'workflowSection'
    )
    ?.classList
    .remove(
      'hidden'
    );

  initialiseWorkflowPhaseAccordions(
    selectedCase
  );


  document
    .getElementById(
      'workflowReceivingNo'
    )
    .textContent =
      selectedCase.receiving_no || '-';


  document
    .getElementById(
      'workflowStockNo'
    )
    .textContent =
      selectedCase.stock_no || '-';


  document
    .getElementById(
      'workflowVin'
    )
    .textContent =
      selectedCase.vin || '-';


  document
    .getElementById(
      'workflowCurrentStep'
    )
    .textContent =
      `Step ${selectedCase.current_step}`;


  document
    .getElementById(
      'workflowStatus'
    )
    .textContent =
      selectedCase.workflow_status ||
      'In Progress';


  document
    .getElementById(
      'workflowAge'
    )
    .textContent =
      calculateProcessAge(
        selectedCase.started_at
      );

    const classificationElement =
    document.getElementById(
        'workflowStockClassification'
    );
    const allocatedCustomerRow =
    document.getElementById(
        'workflowAllocatedCustomerRow'
    );

const allocatedCustomerElement =
    document.getElementById(
        'workflowAllocatedCustomer'
    );

const changeClassificationBtn =
    document.getElementById(
        'changeClassificationBtn'
    );

if (classificationElement) {
    classificationElement.textContent =
        selectedCase.stock_classification ||
        'Stock';
}
if (
    allocatedCustomerRow &&
    allocatedCustomerElement
) {
    if (
        (selectedCase.stock_classification === 'Allocated' || selectedCase.stock_classification === 'Sold') &&
        selectedCase.allocated_customer
    ) {
        allocatedCustomerElement.textContent =
            selectedCase.allocated_customer;

        allocatedCustomerRow.style.display = 'block';
    } else {
        allocatedCustomerElement.textContent = '-';
        allocatedCustomerRow.style.display = 'none';
    }
}
if (changeClassificationBtn) {

    const canChangeClassification =
        userCanHandlePdiRole(
            'Sales Admin'
        );

    changeClassificationBtn.hidden =
        !canChangeClassification;


       changeClassificationBtn.onclick =
    () => {

        const currentClassification =
            selectedCase.stock_classification ||
            'Stock';

        const classificationModal =
            document.getElementById(
                'classificationModal'
            );

        const currentClassificationDisplay =
            document.getElementById(
                'currentClassificationDisplay'
            );

        const classificationSelect =
            document.getElementById(
                'classificationSelect'
            );

        const saveClassificationButton =
            document.getElementById(
                'saveClassificationButton'
            );

        const cancelClassificationButton =
            document.getElementById(
                'cancelClassificationButton'
            );
  
            const allocatedCustomerField =
    document.getElementById(
        'allocatedCustomerField'
    );

const allocatedCustomerInput =
    document.getElementById(
        'allocatedCustomerInput'
    );

        const closeClassificationModalButton =
            document.getElementById(
                'closeClassificationModalButton'
            );

            const updateAllocatedCustomerField = () => {
    if (classificationSelect.value === 'Allocated' || classificationSelect.value === 'Sold') {
        allocatedCustomerField.classList.remove('hidden');

        allocatedCustomerInput.value =
            selectedCase.allocated_customer || '';
    } else {
        allocatedCustomerField.classList.add('hidden');
        allocatedCustomerInput.value = '';
    }
};

classificationSelect.onchange =
    updateAllocatedCustomerField;

        if (
            !classificationModal ||
            !currentClassificationDisplay ||
            !classificationSelect ||
            !saveClassificationButton
        ) {
            alert(
                'Classification modal could not be loaded.'
            );
            return;
        }

        currentClassificationDisplay.textContent =
            currentClassification;

        classificationSelect.value =
            currentClassification;

        classificationModal.classList.remove(
            'hidden'
        );

        const closeClassificationModal =
            () => {
                classificationModal.classList.add(
                    'hidden'
                );
            };

        if (cancelClassificationButton) {
            cancelClassificationButton.onclick =
                closeClassificationModal;
        }

        if (closeClassificationModalButton) {
            closeClassificationModalButton.onclick =
                closeClassificationModal;
        }

        saveClassificationButton.onclick =
            async () => {

                const newClassification =
                    classificationSelect.value;

                if (!newClassification) {
                    alert(
                        'Please select a classification.'
                    );
                    return;
                }

                if (
    newClassification === currentClassification &&
    newClassification !== 'Allocated'
) {
    alert(
        `This vehicle is already classified as ${newClassification}.`
    );
    return;
}
let allocatedCustomer = null;

if (newClassification === 'Allocated' || newClassification === 'Sold') {
    allocatedCustomer =
        allocatedCustomerInput.value.trim() || selectedCase.allocated_customer || null;

    if (!allocatedCustomer && newClassification === 'Allocated') {
        alert(
            'Please enter the Customer Name before saving an Allocated vehicle.'
        );

        allocatedCustomerInput.focus();
        return;
    }
}

try {
                    const {
                        error
                    } =
                        await supabaseClient
                            .from(
                                'pdi_cases'
                            )
                            .update({
    stock_classification: newClassification,
    allocated_customer:
        newClassification === 'Allocated' || newClassification === 'Sold'
            ? allocatedCustomer
            : null
})
                            .eq(
                                'id',
                                selectedCase.id
                            );

                    if (error) {
                        throw error;
                    }

                    selectedCase.stock_classification =
                        newClassification;
                        selectedCase.allocated_customer =
    newClassification === 'Allocated' || newClassification === 'Sold'
        ? allocatedCustomer
        : null;

                    classificationElement.textContent =
                        newClassification;

                    closeClassificationModal();

                    await loadPdiCases();

                    renderPdiDashboard();

                    const priorityMap = {
                        Stock: 'LOW',
                        Allocated: 'MEDIUM',
                        Sold: 'HIGH'
                    };

                    alert(
                        `Classification updated to ${newClassification}.\nPriority is now ${priorityMap[newClassification]}.`
                    );

                } catch (error) {

                    console.error(
                        'Could not update stock classification:',
                        error
                    );

                    alert(
                        'The stock classification could not be updated. Please check the browser console.'
                    );
                }
            };
    }; 
}  

const expectedCompletionElement =
    document.getElementById(
        'workflowExpectedCompletion'
    );

const etaStatusElement =
    document.getElementById(
        'workflowEtaStatus'
    );

const etaAuditElement =
    document.getElementById(
        'workflowEtaAudit'
    );

const systemEtaElement =
    document.getElementById(
        'workflowSystemEta'
    );

const overrideReasonElement =
    document.getElementById(
        'workflowEtaOverrideReasonDisplay'
    );

if (expectedCompletionElement) {

    const etaDate =
        selectedCase.expected_completion_date;

    expectedCompletionElement.textContent =
        etaDate
            ? new Date(
                `${etaDate}T00:00:00`
            ).toLocaleDateString(
                'en-ZA',
                {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                }
            )
            : '-';
}

if (etaStatusElement) {

    const etaDate =
        selectedCase.expected_completion_date;

    if (!etaDate) {

        etaStatusElement.textContent =
            '';

    } else {

        const today =
            new Date();

        today.setHours(
            0,
            0,
            0,
            0
        );

        const expectedDate =
            new Date(
                `${etaDate}T00:00:00`
            );

        const diffMs =
            expectedDate.getTime() -
            today.getTime();

        const diffDays =
            Math.ceil(
                diffMs /
                (1000 * 60 * 60 * 24)
            );

        if (
            selectedCase.workflow_status ===
            'Completed'
        ) {

            etaStatusElement.textContent =
                'Completed';

        } else if (
            diffDays < 0
        ) {

            etaStatusElement.textContent =
                'Overdue';

        } else if (
            diffDays <= 1
        ) {

            etaStatusElement.textContent =
                'At Risk';

        } else {

            etaStatusElement.textContent =
                'On Track';
        }
    }
}

if (
    etaAuditElement &&
    systemEtaElement &&
    overrideReasonElement
) {

    const hasOverride =
        Boolean(
            selectedCase
                .expected_completion_override_reason
        );

    if (hasOverride) {

        etaAuditElement
            .classList
            .remove('hidden');

        const systemEta =
            selectedCase
                .system_expected_completion_date;

        systemEtaElement.textContent =
            systemEta
                ? new Date(
                    `${systemEta}T00:00:00`
                ).toLocaleDateString(
                    'en-ZA',
                    {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                    }
                )
                : '-';

        overrideReasonElement.textContent =
            selectedCase
                .expected_completion_override_reason ||
            '-';

        if (etaStatusElement) {
            etaStatusElement.textContent =
                'Overridden';
        }

    } else {

        etaAuditElement
            .classList
            .add('hidden');

        systemEtaElement.textContent =
            '-';

        overrideReasonElement.textContent =
            '-';
    }
}

const etaOverrideToggle =
    document.getElementById(
        'workflowEtaOverrideToggle'
    );

const etaOverrideFields =
    document.getElementById(
        'workflowEtaOverrideFields'
    );

const etaOverrideDate =
    document.getElementById(
        'workflowEtaOverrideDate'
    );

const etaOverrideReason =
    document.getElementById(
        'workflowEtaOverrideReason'
    );

const etaOverrideOther =
    document.getElementById(
        'workflowEtaOverrideOther'
    );

const etaOverrideSave =
    document.getElementById(
        'workflowEtaOverrideSave'
    );

if (
    etaOverrideDate &&
    selectedCase.expected_completion_date
) {
    etaOverrideDate.value =
        selectedCase.expected_completion_date;
}

if (
    etaOverrideToggle &&
    etaOverrideFields
) {

    etaOverrideToggle.onclick =
        function () {

            etaOverrideFields
                .classList
                .toggle('hidden');
        };
}

if (etaOverrideReason && etaOverrideOther) {
    const syncOtherReason = () => {
        const other = etaOverrideReason.value === 'Other';
        etaOverrideOther.classList.toggle('hidden', !other);
        etaOverrideOther.hidden = !other;
        etaOverrideOther.style.display = other ? 'block' : 'none';
        etaOverrideOther.required = other;
    };
    etaOverrideReason.onchange = syncOtherReason;
    etaOverrideReason.oninput = syncOtherReason;
    syncOtherReason();
}

if (
    etaOverrideSave &&
    etaOverrideDate &&
    etaOverrideReason
) {

    etaOverrideSave.onclick =
        async function () {

            const newDate =
                etaOverrideDate.value;

            const selectedReason =
                etaOverrideReason.value;

            const finalReason =
                selectedReason === 'Other'
                    ? etaOverrideOther
                        ?.value
                        .trim()
                    : selectedReason;

            if (!newDate) {

                alert(
                    'Please select a new expected completion date.'
                );

                return;
            }

            if (!finalReason) {
                if (selectedReason === 'Other' && etaOverrideOther) {
                    etaOverrideOther.classList.remove('hidden');
                    etaOverrideOther.hidden = false;
                    etaOverrideOther.style.display = 'block';
                    etaOverrideOther.focus();
                }

                alert(
                    'Please select or enter a reason for the ETA override.'
                );

                return;
            }

            etaOverrideSave.disabled =
                true;

            etaOverrideSave.textContent =
                'Saving...';

            try {

                const {
                    data, error
                } =
                    await supabaseClient
                        .from(
                            'pdi_cases'
                        )
                        .update(
                            {
                                expected_completion_date:
                                    newDate,

                                expected_completion_override_reason:
                                    finalReason,

                                updated_at:
                                    new Date()
                                        .toISOString()
                            }
                        )
                        .eq(
                            'id',
                            selectedCase.id
                        )
                        .select('id,expected_completion_date,expected_completion_override_reason')
                        .single();

                if (error) {
                    throw error;
                }
                if (!data || data.expected_completion_date !== newDate) throw new Error('ETA update was not confirmed by the database.');

                selectedCase
                    .expected_completion_date =
                    newDate;

                selectedCase
                    .expected_completion_override_reason =
                    finalReason;

                expectedCompletionElement
                    .textContent =
                    new Date(
                        `${newDate}T00:00:00`
                    )
                    .toLocaleDateString(
                        'en-ZA',
                        {
                            day:
                                '2-digit',
                            month:
                                'short',
                            year:
                                'numeric'
                        }
                    );

                etaStatusElement
                    .textContent =
                    'Overridden';

                etaOverrideFields
                    .classList
                    .add('hidden');

                alert(
                    'Expected completion date updated successfully.'
                );

            } catch (error) {

                console.error(
                    'Could not update ETA:',
                    error
                );

                alert(
                    'The expected completion date could not be updated: ' + (error.message || 'Unknown error')
                );

            } finally {

                etaOverrideSave.disabled =
                    false;

                etaOverrideSave.textContent =
                    'Save New ETA';
            }
        };
}

  document
    .getElementById(
      'workflowVehicleDescription'
    )
    .textContent =
      [
        selectedCase.make,
        selectedCase.model,
        selectedCase.vin
      ]
        .filter(Boolean)
        .join(' - ');


  if (!options.preserveScroll) document
    .getElementById(
      'workflowSection'
    )
    ?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });

}

async function initialiseBodybuilderPhase(selectedCase) {

    const requiredSelect =
        document.getElementById('bodybuilderRequired');

    const detailsFields =
        document.getElementById('bodybuilderDetailsFields');

    const saveButton =
        document.getElementById('saveBodybuilderDetailsBtn');

    const status =
        document.getElementById('bodybuilderPhaseStatus');


const checkoutButton =
    document.getElementById(
        'bodybuilderCheckoutBtn'
    );

const returnButton =
    document.getElementById(
        'bodybuilderReturnBtn'
    );

    if (
        !requiredSelect ||
        !detailsFields ||
        !saveButton
    ) {
        console.warn(
            'Bodybuilder controls not found.'
        );
        return;
    }

    // Reset display whenever another vehicle is opened
    if (checkoutButton) checkoutButton.onclick = null;
    if (returnButton) returnButton.onclick = null;
    requiredSelect.value = '';
    detailsFields.classList.add('hidden');

    status.textContent = 'Pending Decision';
    const {
    data: existingVisit,
    error: loadError
} =
    await supabaseClient
        .from('pdi_bodybuilder_visits')
        .select(`
            id,
            bodybuilder_required,
            supplier_name,
            body_description,
            estimated_days,
            started_at,
            status,
            checkout_at,
            returned_at
        `)
        .eq(
            'pdi_case_id',
            selectedCase.id
        )
        .maybeSingle();

if (loadError) {

    console.error('Could not load bodybuilder details:', loadError);
    status.textContent = 'Could not load Bodybuilder data: ' + loadError.message;
    saveButton.disabled = true;
    if (checkoutButton) checkoutButton.disabled = true;
    if (returnButton) returnButton.disabled = true;
    return;
}

if (existingVisit) {

    if (
        existingVisit.bodybuilder_required === false
    ) {

        requiredSelect.value =
            'not_applicable';

        detailsFields.classList.add(
            'hidden'
        );

        status.textContent =
            existingVisit.status ||
            'Not Applicable';

    } else if (
        existingVisit.bodybuilder_required === true
    ) {

        requiredSelect.value =
            'yes';

        detailsFields.classList.remove(
            'hidden'
        );

        document
            .getElementById(
                'bodybuilderSupplier'
            )
            .value =
                existingVisit.supplier_name ||
                '';

        document
            .getElementById(
                'bodybuilderDescription'
            )
            .value =
                existingVisit.body_description ||
                '';

        document
            .getElementById(
                'bodybuilderEstimatedDays'
            )
            .value =
                existingVisit.estimated_days ||
                '';

        const bodybuilderStartDate =
            document.getElementById(
                'bodybuilderStartDate'
            );

        if (bodybuilderStartDate) {
            bodybuilderStartDate.value =
                existingVisit.started_at
                    ? String(existingVisit.started_at).slice(0, 10)
                    : '';
        }

        status.textContent =
            existingVisit.status ||
            'Bodybuilder Required';
    }
}

const checkoutPanel =
    document.getElementById(
        'bodybuilderCheckoutPanel'
    );


const returnPanel =
    document.getElementById(
        'bodybuilderReturnPanel'
    );
if (checkoutPanel) {
    checkoutPanel.classList.add('hidden');
}

if (returnPanel) {
    returnPanel.classList.add('hidden');
}

if (existingVisit) {

    if (
        existingVisit.status ===
        'Ready for Dispatch'
    ) {

        checkoutPanel
            ?.classList
            .remove('hidden');
    }

    if (
        existingVisit.status ===
        'At Bodybuilder'
    ) {

        returnPanel
            ?.classList
            .remove('hidden');
    }
}

if (
    checkoutButton &&
    existingVisit?.status === 'Ready for Dispatch'
) {

    checkoutButton.onclick = async function () {

        const checkoutPhotos = [
            {
                type: 'Front',
                inputId: 'bodybuilderCheckoutFront'
            },
            {
                type: 'Rear',
                inputId: 'bodybuilderCheckoutRear'
            },
            {
                type: 'Left Side',
                inputId: 'bodybuilderCheckoutLeft'
            },
            {
                type: 'Right Side',
                inputId: 'bodybuilderCheckoutRight'
            },
            {
                type: 'Fuel Gauge',
                inputId: 'bodybuilderCheckoutFuel'
            }
        ];

        const missingPhotos =
            checkoutPhotos.filter(
                item => {
                    const input =
                        document.getElementById(
                            item.inputId
                        );

                    return !input?.files?.[0];
                }
            );

        if (missingPhotos.length) {

            alert(
                'Please capture all five required check-out photographs before dispatch.'
            );

            return;
        }

        checkoutButton.disabled = true;
        checkoutButton.textContent =
            'Dispatching...';

        try {

            const {
                data: {
                    user
                },
                error: userError
            } =
                await supabaseClient
                    .auth
                    .getUser();

            if (userError || !user) {
                throw (
                    userError ||
                    new Error(
                        'No authenticated user found.'
                    )
                );
            }

            for (
                const photoItem
                of checkoutPhotos
            ) {

                const input =
                    document.getElementById(
                        photoItem.inputId
                    );

                const file =
                    input.files[0];

                const extension =
                    file.name
                        .split('.')
                        .pop()
                        ?.toLowerCase() ||
                    'jpg';

                const safeType =
                    photoItem.type
                        .toLowerCase()
                        .replace(
                            /[^a-z0-9]+/g,
                            '-'
                        );

                const storagePath =
                    `${selectedCase.receiving_no}/checkout/${safeType}.${extension}`;

                const {
                    error: uploadError
                } =
                    await supabaseClient
                        .storage
                        .from(
                            'bodybuilder-photos'
                        )
                        .upload(
                            storagePath,
                            file,
                            {
                                contentType:
                                    file.type ||
                                    'image/jpeg',

                                upsert:
                                    true
                            }
                        );

                if (uploadError) {
                    throw uploadError;
                }

                const {
                    error: photoRecordError
                } =
                    await supabaseClient
                        .from(
                            'pdi_bodybuilder_photos'
                        )
                        .upsert(
                            {
                                bodybuilder_visit_id:
                                    existingVisit.id,

                                pdi_case_id:
                                    selectedCase.id,

                                receiving_no:
                                    selectedCase.receiving_no,

                                photo_stage:
                                    'Checkout',

                                photo_type:
                                    photoItem.type,

                                storage_path:
                                    storagePath,

                                captured_at:
                                    new Date()
                                        .toISOString(),

                                uploaded_by:
                                    user.id
                            },
                            {
                                onConflict:
                                    'bodybuilder_visit_id,photo_stage,photo_type'
                            }
                        );

                if (photoRecordError) {
                    throw photoRecordError;
                }
            }

            const checkoutTime =
                new Date().toISOString();

            const {
                error: checkoutError
            } =
                await supabaseClient
                    .from(
                        'pdi_bodybuilder_visits'
                    )
                    .update(
                        {
                            status:
                                'At Bodybuilder',

                            checkout_at:
                                checkoutTime,

                            checkout_by:
                                user.id,

                            updated_at:
                                checkoutTime
                        }
                    )
                    .eq(
                        'id',
                        existingVisit.id
                    );

            if (checkoutError) {
                throw checkoutError;
            }

            existingVisit.status =
                'At Bodybuilder';

            existingVisit.checkout_at =
                checkoutTime;

            status.textContent =
                'At Bodybuilder';

            checkoutPanel
                ?.classList
                .add('hidden');

            returnPanel
                ?.classList
                .remove('hidden');

            await initialiseBodybuilderPhase(selectedCase);
            await attachBodybuilderDispatchStatus();
            renderPdiVehicleTable();
            alert('Vehicle dispatched to bodybuilder successfully. Return controls are now ready.');

        } catch (error) {

            console.error(
                'Could not dispatch vehicle to bodybuilder:',
                error
            );

            alert(
                'The vehicle could not be dispatched. Please check the browser console.'
            );

        } finally {

            checkoutButton.disabled =
                false;

            checkoutButton.textContent =
                'Confirm Vehicle Dispatched';
        }
    };
}
if (
    returnButton &&
    existingVisit?.status === 'At Bodybuilder'
) {

    returnButton.onclick = async function () {

        const returnPhotos = [
            {
                type: 'Front',
                inputId: 'bodybuilderReturnFront'
            },
            {
                type: 'Rear',
                inputId: 'bodybuilderReturnRear'
            },
            {
                type: 'Left Side',
                inputId: 'bodybuilderReturnLeft'
            },
            {
                type: 'Right Side',
                inputId: 'bodybuilderReturnRight'
            },
            {
                type: 'Fuel Gauge',
                inputId: 'bodybuilderReturnFuel'
            }
        ];

        const missingPhotos =
            returnPhotos.filter(
                item => {
                    const input =
                        document.getElementById(
                            item.inputId
                        );

                    return !input?.files?.[0];
                }
            );

        if (missingPhotos.length) {

            alert(
                'Please capture all five required return photographs before confirming the vehicle return.'
            );

            return;
        }

        returnButton.disabled = true;
        returnButton.textContent =
            'Confirming Return...';

        try {

            const {
                data: {
                    user
                },
                error: userError
            } =
                await supabaseClient
                    .auth
                    .getUser();

            if (userError || !user) {
                throw (
                    userError ||
                    new Error(
                        'No authenticated user found.'
                    )
                );
            }

            for (
                const photoItem
                of returnPhotos
            ) {

                const input =
                    document.getElementById(
                        photoItem.inputId
                    );

                const file =
                    input.files[0];

                const extension =
                    file.name
                        .split('.')
                        .pop()
                        ?.toLowerCase() ||
                    'jpg';

                const safeType =
                    photoItem.type
                        .toLowerCase()
                        .replace(
                            /[^a-z0-9]+/g,
                            '-'
                        );

                const storagePath =
                    `${selectedCase.receiving_no || 'case-'+selectedCase.id}/return/${safeType}.${extension}`;

                const {
                    error: uploadError
                } =
                    await supabaseClient
                        .storage
                        .from(
                            'bodybuilder-photos'
                        )
                        .upload(
                            storagePath,
                            file,
                            {
                                contentType:
                                    file.type ||
                                    'image/jpeg',

                                upsert:
                                    true
                            }
                        );

                if (uploadError) {
                    throw uploadError;
                }

                const {
                    error: photoRecordError
                } =
                    await supabaseClient
                        .from(
                            'pdi_bodybuilder_photos'
                        )
                        .upsert(
                            {
                                bodybuilder_visit_id:
                                    existingVisit.id,

                                pdi_case_id:
                                    selectedCase.id,

                                receiving_no:
                                    selectedCase.receiving_no,

                                photo_stage:
                                    'Return',

                                photo_type:
                                    photoItem.type,

                                storage_path:
                                    storagePath,

                                captured_at:
                                    new Date()
                                        .toISOString(),

                                uploaded_by:
                                    user.id
                            },
                            {
                                onConflict:
                                    'bodybuilder_visit_id,photo_stage,photo_type'
                            }
                        );

                if (photoRecordError) {
                    throw photoRecordError;
                }
            }

            const returnTime =
                new Date().toISOString();

            const {
                error: returnError
            } =
                await supabaseClient
                    .from(
                        'pdi_bodybuilder_visits'
                    )
                    .update(
                        {
                            status:
                                'Completed',

                            returned_at:
                                returnTime,

                            returned_by:
                                user.id,

                            updated_at:
                                returnTime
                        }
                    )
                    .eq(
                        'id',
                        existingVisit.id
                    );

            if (returnError) {
                throw returnError;
            }

            existingVisit.status =
                'Completed';

            existingVisit.returned_at =
                returnTime;

            status.textContent =
                'Bodybuilder Complete';

            returnPanel
                ?.classList
                .add('hidden');

            await initialiseBodybuilderPhase(selectedCase);
            await attachBodybuilderDispatchStatus();
            renderPdiVehicleTable();
            alert('Vehicle return from bodybuilder confirmed successfully.');

        } catch (error) {

            console.error(
                'Could not confirm vehicle return:',
                error
            );

            alert('Vehicle return could not be confirmed: ' + (error?.message || 'Unknown error'));

        } finally {

            returnButton.disabled =
                false;

            returnButton.textContent =
                'Confirm Vehicle Returned';
        }
    };
}
    requiredSelect.onchange = function () {

        if (requiredSelect.value === 'yes') {

            detailsFields.classList.remove('hidden');

            status.textContent =
                'Bodybuilder Required';

        } else if (
            requiredSelect.value ===
            'not_applicable'
        ) {

            detailsFields.classList.add('hidden');

            status.textContent =
                'Not Applicable';

        } else {

            detailsFields.classList.add('hidden');

            status.textContent =
                'Pending Decision';
        }
    };

saveButton.onclick = async function () {

        const decision = requiredSelect.value;

        if (!decision) {
            alert('Please select whether a bodybuilder is required.');
            return;
        }

        const supplier =
            document.getElementById('bodybuilderSupplier')
                ?.value.trim() || null;

        const bodyDescription =
            document.getElementById('bodybuilderDescription')
                ?.value.trim() || null;

        const estimatedDays =
            Number(
                document.getElementById('bodybuilderEstimatedDays')
                    ?.value
            ) || null;

        const startDate =
            document.getElementById('bodybuilderStartDate')
                ?.value || null;

        if (decision === 'yes') {
            if (!supplier || !bodyDescription || !estimatedDays || !startDate) {
                alert(
                    'Please enter the supplier, body being fitted, estimated fitment days and Bodybuilder Start Date.'
                );
                return;
            }
        }

        const bodybuilderRequired = decision === 'yes';
        if (existingVisit?.checkout_at || existingVisit?.returned_at || ['At Bodybuilder','Completed'].includes(existingVisit?.status)) {
            alert('This vehicle has already been dispatched or returned. Bodybuilder details cannot be reset through this form.');
            return;
        }
        const bodybuilderStatus = bodybuilderRequired ? 'Ready for Dispatch' : 'Not Applicable';

        saveButton.disabled = true;
        saveButton.textContent = 'Saving...';

        try {
            const now = new Date().toISOString();

            const payload = {
                pdi_case_id: selectedCase.id,
                receiving_no: selectedCase.receiving_no || null,
                bodybuilder_required: bodybuilderRequired,
                supplier_name: bodybuilderRequired ? supplier : null,
                body_description: bodybuilderRequired ? bodyDescription : null,
                estimated_days: bodybuilderRequired ? estimatedDays : null,
                started_at:
                    bodybuilderRequired && startDate
                        ? new Date(`${startDate}T00:00:00`).toISOString()
                        : null,
                status: bodybuilderStatus,
                updated_at: now
            };

            const {
                data: existingRows,
                error: existingError
            } = await supabaseClient
                .from('pdi_bodybuilder_visits')
                .select('id')
                .eq('pdi_case_id', selectedCase.id)
                .limit(1);

            if (existingError) throw existingError;

            let saveError = null;

            if (existingRows?.length) {
                const result = await supabaseClient
                    .from('pdi_bodybuilder_visits')
                    .update(payload)
                    .eq('id', existingRows[0].id);

                saveError = result.error;
            } else {
                const result = await supabaseClient
                    .from('pdi_bodybuilder_visits')
                    .insert(payload);

                saveError = result.error;
            }

            if (saveError) throw saveError;

            status.textContent =
                bodybuilderRequired
                    ? 'Ready for Dispatch'
                    : 'Not Applicable';

            await initialiseBodybuilderPhase(selectedCase);

            alert('Bodybuilder details saved successfully.');

        } catch (error) {
            console.error(
                'Could not save bodybuilder details:',
                error
            );

            const message =
                error?.message ||
                'Unknown database error';

            alert(
                'Bodybuilder details could not be saved. ' +
                message
            );
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = 'Save Bodybuilder Details';
        }
    };}
/* =========================================================
   WORKFLOW PHASE ACCORDIONS
   Every phase can be reviewed manually. The phase containing
   the current workflow step opens automatically.
========================================================= */

function initialiseWorkflowPhaseAccordions(selectedCase) {

    const workflow =
        document.getElementById('workflowSection');

    if (!workflow) return;

    const sections =
        Array.from(
            workflow.querySelectorAll('.phase-section')
        );

    sections.forEach((section, index) => {

        const heading =
            section.querySelector(':scope > .phase-heading');

        if (!heading) return;

        if (heading.dataset.phaseAccordionBound !== '1') {

            heading.dataset.phaseAccordionBound = '1';
            heading.setAttribute('role', 'button');
            heading.setAttribute('tabindex', '0');

            const toggle = () => {
                section.classList.toggle(
                    'workflow-phase-collapsed'
                );

                heading.setAttribute(
                    'aria-expanded',
                    String(
                        !section.classList.contains(
                            'workflow-phase-collapsed'
                        )
                    )
                );
            };

            heading.addEventListener('click', toggle);

            heading.addEventListener(
                'keydown',
                event => {
                    if (
                        event.key === 'Enter' ||
                        event.key === ' '
                    ) {
                        event.preventDefault();
                        toggle();
                    }
                }
            );
        }

        section.classList.add(
            'workflow-phase-collapsed'
        );

        heading.setAttribute(
            'aria-expanded',
            'false'
        );

        const dbPhase =
            Number(selectedCase?.current_phase || 0);

        const shouldOpen =
            (dbPhase <= 1 && index === 0) ||
            (dbPhase === 2 && index === 2) ||
            (dbPhase === 3 && index === 3) ||
            (dbPhase >= 4 && index === 4);

        if (shouldOpen) {
            section.classList.remove(
                'workflow-phase-collapsed'
            );

            heading.setAttribute(
                'aria-expanded',
                'true'
            );
        }
    });
}

/* =========================================================
   CLOSE WORKFLOW
========================================================= */

document
  .getElementById(
    'closeWorkflowButton'
  )
  ?.addEventListener(
    'click',
    () => {

      document
        .getElementById(
          'workflowSection'
        )
        ?.classList
        .add(
          'hidden'
        );
    }
  );
  /* =========================================================
   SECTION 3
   LOAD + RENDER COMPLETE VEHICLE WORKFLOW
========================================================= */

let selectedPdiCaseId = null;
let selectedPdiSteps = [];
let selectedPdiStep = null;
let pdiStepCompletionInProgress = false;

/* =========================================================
   LOAD ALL STEPS FOR ONE PDI CASE
========================================================= */

async function loadPdiWorkflowSteps(caseId) {

  const {
    data,
    error
  } =
    await supabaseClient
      .from('pdi_case_steps')
      .select(`
        id,
        pdi_case_id,
        step_no,
        phase_no,
        activity,
        responsible_role,
        step_status,
        completed_by_name,
        completed_at,
        comments,
        attachment_url,
        attachment_name,
        attachment_required,
 reopened_by,
reopened_by_name,
reopened_at,
reopen_reason
      `)
      .eq(
        'pdi_case_id',
        caseId
      )
      .order(
        'step_no',
        {
          ascending: true
        }
      );


  if (error) {

    console.error(
      'Could not load PDI workflow steps:',
      error
    );

    return false;
  }


  selectedPdiCaseId =
    caseId;


  selectedPdiSteps =
    data || [];


  renderPdiWorkflowSteps();

  updateAdminHistoricalCloseoutButton();

  return true;
}


/* =========================================================
   RENDER ALL FOUR PHASES
========================================================= */

function renderPdiWorkflowSteps() {

  const phase1 =
    document.getElementById(
      'phase1Steps'
    );

  const phase2 =
    document.getElementById(
      'phase2Steps'
    );

  const phase3 =
    document.getElementById(
      'phase3Steps'
    );

  const phase4 =
    document.getElementById(
      'phase4Steps'
    );


  if (
    !phase1 ||
    !phase2 ||
    !phase3 ||
    !phase4
  ) {

    console.error(
      'One or more PDI phase containers were not found.'
    );

    return;
  }


  phase1.innerHTML = '';
  phase2.innerHTML = '';
  phase3.innerHTML = '';
  phase4.innerHTML = '';

  /*
    Older / pre-arrival PDI records may not yet have their
    pdi_case_steps rows. Render the master step templates as
    pending rows so every phase remains visible and reviewable.
    Once real case-step rows exist they remain the source of truth.
  */
  const selectedCase =
    pdiCases.find(
      item =>
        Number(item.id) ===
        Number(selectedPdiCaseId)
    );

  const workflowSteps =
    selectedPdiSteps.length
      ? selectedPdiSteps
      : (pdiStepTemplates || []).map(
          template => ({
            id: null,
            pdi_case_id: selectedPdiCaseId,
            step_no: template.step_no,
            phase_no: template.phase_no,
            activity: template.activity,
            responsible_role: template.responsible_role,
            step_status: 'Pending',
            completed_by_name: null,
            completed_at: null,
            comments: null,
            template_only: true
          })
        );

  workflowSteps.forEach(
    step => {

      const html =
        buildPdiStepHtml(
          step
        );


      switch (
        Number(
          step.phase_no
        )
      ) {

        case 1:
          phase1.insertAdjacentHTML(
            'beforeend',
            html
          );
          break;

        case 2:
          phase2.insertAdjacentHTML(
            'beforeend',
            html
          );
          break;

        case 3:
          phase3.insertAdjacentHTML(
            'beforeend',
            html
          );
          break;

        case 4:
          phase4.insertAdjacentHTML(
            'beforeend',
            html
          );
          break;
      }
    }
  );


  attachPdiStepButtons();
}


/* =========================================================
   CREATE ONE WORKFLOW STEP
========================================================= */

function buildPdiStepHtml(step) {

  const selectedCase =
    pdiCases.find(
      item =>
        item.id ===
        selectedPdiCaseId
    );


  const isCurrent =
    Number(
      selectedCase?.current_step
    ) ===
    Number(
      step.step_no
    );


  const isCompleted =
    step.step_status ===
    'Completed';
  const isNotApplicable = step.step_status === 'Not Applicable';


  let rowClass =
    'workflow-step';


  if (isCompleted) {

    rowClass +=
      ' completed';

  } else if (isCurrent) {

    rowClass +=
      ' current';
  }


  let statusClass =
    'status-pending';


  let statusLabel =
    'Pending';


  if (isNotApplicable) {
    statusClass = 'status-not-applicable';
    statusLabel = 'Not Applicable';
  } else if (isCompleted) {

    statusClass =
      'status-completed';

    statusLabel =
      'Completed';

  } else if (isCurrent) {

    statusClass =
      'status-active';

    statusLabel =
      'Current';
  }


  const completedDetail =
    isCompleted
      ? `
        <span>
          ${
            step.completed_by_name
              ? `Completed by ${escapePdiHtml(step.completed_by_name)}`
              : 'Completed'
          }
          ${
            step.completed_at
              ? ` · ${formatPdiDateTime(step.completed_at)}`
              : ''
          }
        </span>
      `
      : '';

const stepAttachmentHtml =
    step.attachment_url
        ? `<span class="workflow-step-attachment">📎 <button type="button" class="pdi-view-step-attachment" data-step-id="${Number(step.id)}" style="border:0;background:none;padding:0;color:#1764a2;text-decoration:underline;cursor:pointer;font:inherit;">${escapePdiHtml(step.attachment_name || 'View document')}</button></span>`
        : '';

const reopenAuditHtml =
    step.reopened_at
        ? `
            <span class="workflow-step-reopen-audit">
                Reopened by ${
                    escapePdiHtml(
                        step.reopened_by_name || 'Administrator'
                    )
                }${
                    step.reopened_at
                        ? ` · ${formatPdiDateTime(step.reopened_at)}`
                        : ''
                }${
                    step.reopen_reason
                        ? ` · Reason: ${escapePdiHtml(step.reopen_reason)}`
                        : ''
                }
            </span>
        `
        : '';
const canAction =
  userCanHandlePdiRole(
    step.responsible_role
  );

  // Temporarily allow out-of-phase work on active received cases.
  const isCurrentPhase = selectedCase?.workflow_status === 'In Progress' && Number(selectedCase?.current_phase) > 0;
const isCurrentStep =
    Number(step.step_no) ===
    Number(selectedCase?.current_step);
let actionButton = '';

const canReopen =
    isCompleted &&
    pdiUserProfile?.is_admin === true;

if (canReopen) {

    actionButton = `
        <button
            type="button"
            class="action-button reopen-pdi-step-button"
            data-step-id="${step.id}"
        >
            Reverse Completion
        </button>
    `;

} else if (
    !step.template_only &&
    isCurrentPhase &&
    !isCompleted &&
    !isNotApplicable &&
    canAction
) {

    actionButton = `
        <button
            type="button"
            class="action-button complete-pdi-step-button"
            data-step-id="${step.id}"
        >
            Complete
        </button>
    `;

} else if (
    isCurrentPhase &&
    !isCompleted &&
    !isNotApplicable &&
    !canAction
) {

    actionButton = `
        <span
            class="status-badge status-pending"
            title="This step must be completed by ${escapePdiHtml(
                step.responsible_role
            )}"
        >
            Awaiting ${
                escapePdiHtml(
                    step.responsible_role
                )
            }
        </span>
    `;

} else {

    actionButton = `
        <span
            class="status-badge ${statusClass}" ${isNotApplicable ? 'style="background:#e5e7eb;color:#374151"' : ''}
        >
            ${statusLabel}
        </span>
    `;
}


  return `
    <div class="${rowClass}" data-workflow-step-id="${Number(step.id)}">

      <div class="step-number">
        ${
          isCompleted
            ? '✓'
            : step.step_no
        }
      </div>


      <div class="step-info">

        <strong>
          Step ${step.step_no} —
          ${escapePdiHtml(step.activity)}
        </strong>

        ${completedDetail}
        ${stepAttachmentHtml}

${reopenAuditHtml}

${
    step.comments
        ? `
            <span>
                Notes:
                ${escapePdiHtml(step.comments)}
            </span>
        `
        : ''
}

      </div>


      <div class="step-responsible">

        ${escapePdiHtml(
          step.responsible_role ||
          '-'
        )}

      </div>


      <div>

        ${actionButton}

      </div>

    </div>
  `;
}


/* =========================================================
   BUTTON HANDLERS
========================================================= */

async function openPdiStepAttachment(stepId, button) {
  const step = selectedPdiSteps.find(item => Number(item.id) === Number(stepId));
  if (!step?.attachment_url) {
    alert('This workflow step has no saved document.');
    return;
  }

  const path = String(step.attachment_url).trim();
  // Attachments are stored as relative paths in this existing Supabase bucket.
  if (!path.startsWith('pdi-cases/') || path.includes('..')) {
    alert('This document has an unsupported storage reference. Please contact an administrator.');
    return;
  }

  button.disabled = true;
  try {
    const { data, error } = await supabaseClient.storage
      .from('bodybuilder-photos')
      .createSignedUrl(path, 120);
    if (error) throw error;
    if (!data?.signedUrl) throw new Error('No document link was returned.');

    const link = document.createElement('a');
    link.href = data.signedUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    console.error('Could not open PDI attachment:', error);
    alert('Could not access this document. Check that the file exists and that your account has storage access. ' + (error?.message || ''));
  } finally {
    button.disabled = false;
  }
}

function attachPdiStepButtons() {
  document.querySelectorAll('.pdi-view-step-attachment').forEach(button => {
    button.addEventListener('click', () => {
      openPdiStepAttachment(button.dataset.stepId, button);
    });
  });


  document
    .querySelectorAll(
      '.complete-pdi-step-button'
    )
    .forEach(
      button => {

        button.addEventListener(
          'click',
          () => {

            const stepId =
              Number(
                button.dataset.stepId
              );


    const stepRecord =
    selectedPdiSteps.find(
        step =>
            Number(step.id) ===
            Number(stepId)
    );
if (
    Number(stepRecord?.step_no) === 43
) {
    openModificationReportedModal(
        stepRecord
    );

    return;
}

if (
    Number(stepRecord?.step_no) === 44
) {
    openWarrantyRegistrationModal(
        stepRecord
    );

    return;
}

if (
    Number(stepRecord?.step_no) === 45
) {
    openDigitalDeliveryNoteModal(
        stepRecord
    );

    return;
}
openPdiStepModal(
    stepId
);
        }
    );
});
}


function openDigitalDeliveryNoteModal(stepRecord) {

    const selectedCase =
        pdiCases.find(
            item =>
                Number(item.id) ===
                Number(selectedPdiCaseId)
        );

    const existingModal =
        document.getElementById(
            'digitalDeliveryNoteModal'
        );

    if (existingModal) {
        existingModal.remove();
    }

    const modal =
        document.createElement('div');

    modal.id =
        'digitalDeliveryNoteModal';

    modal.className =
        'pdi-modal-overlay';

    modal.innerHTML = `
        <div class="pdi-modal-card delivery-note-modal">

            <h3>
                Delivery and Acceptance Receipt
            </h3>

            <p>
                Complete the customer handover and delivery inspection.
            </p>

            <div class="delivery-section">

                <h4>
                    Customer Details
                </h4>

                <label>
                    Company / Customer Name
                </label>

                <input
                    type="text"
                    id="deliveryCustomerName"
                />

                <label>
                    Responsible Person
                </label>

                <input
                    type="text"
                    id="deliveryResponsiblePerson"
                />

                <label>
                    Contact Number
                </label>

                <input
                    type="text"
                    id="deliveryContactNumber"
                />

            </div>

            <div class="delivery-section">

                <h4>
                    Vehicle Details
                </h4>

                <div class="delivery-grid">

                    <div>
                        <label>Make</label>

                        <input
                            type="text"
                            id="deliveryMake"
                            value="${selectedCase?.make || ''}"
                            readonly
                        />
                    </div>

                    <div>
                        <label>Model</label>

                        <input
                            type="text"
                            id="deliveryModel"
                            value="${selectedCase?.model || ''}"
                            readonly
                        />
                    </div>

                    <div>
                        <label>VIN</label>

                        <input
                            type="text"
                            id="deliveryVin"
                            value="${selectedCase?.vin || ''}"
                            readonly
                        />
                    </div>

                    <div>
                        <label>Stock No.</label>

                        <input
                            type="text"
                            id="deliveryStockNo"
                            value="${selectedCase?.stock_no || ''}"
                            readonly
                        />
                    </div>

                    <div>
                        <label>
                            Mileage at Delivery
                        </label>

                        <input
                            type="number"
                            id="deliveryMileage"
                            min="0"
                        />
                    </div>

                    <div>
                        <label>
                            Delivery Date
                        </label>

                        <input
                            type="date"
                            id="deliveryDate"
                        />
                    </div>

                </div>

            </div>

            <div class="delivery-section">
                <h4>Delivery Evidence</h4>
                <label>Manual Delivery Checksheet (optional)</label>
                <input type="file" id="manualDeliveryChecksheet" accept=".pdf,.jpg,.jpeg,.png" />
                <small>Use this when delivery is performed by a driver without the salesperson present.</small>
                <label>Delivery Photo</label>
                <input type="file" id="deliveryPhoto" accept="image/*" capture="environment" required />
                <small>One delivery photo is required.</small>
            </div>

            <div
                class="delivery-section"
                id="deliveryChecklistSection"
            >

                <h4>
                    Handover Checklist
                </h4>

                <p>
                    Complete each item before continuing.
                </p>

                <div id="deliveryChecklistItems"></div>

            </div>

            <div
                id="deliveryNoteMessage"
                class="modal-message"
            ></div>

            <div class="pdi-modal-actions">

                <button
                    type="button"
                    id="cancelDigitalDeliveryNote"
                    class="secondary-button"
                >
                    Cancel
                </button>

                <button
                    type="button"
                    id="saveDigitalDeliveryNote"
                    class="primary-button"
                >
                    Continue
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(modal);

    const message =
        document.getElementById(
            'deliveryNoteMessage'
        );

    const checklistContainer =
        document.getElementById(
            'deliveryChecklistItems'
        );

    document
        .getElementById(
            'cancelDigitalDeliveryNote'
        )
        .addEventListener(
            'click',
            () => {
                modal.remove();
            }
        );

    document
        .getElementById(
            'saveDigitalDeliveryNote'
        )
        .addEventListener(
            'click',
            async () => {

                const customerName =
                    document
                        .getElementById(
                            'deliveryCustomerName'
                        )
                        .value
                        .trim();

                const responsiblePerson =
                    document
                        .getElementById(
                            'deliveryResponsiblePerson'
                        )
                        .value
                        .trim();

                const mileage =
                    document
                        .getElementById(
                            'deliveryMileage'
                        )
                        .value;

                const deliveryDate =
                    document
                        .getElementById(
                            'deliveryDate'
                        )
                        .value;

                const deliveryPhotoFile =
                    document.getElementById('deliveryPhoto')?.files?.[0] || null;

                if (
                    !customerName ||
                    !responsiblePerson ||
                    !mileage ||
                    !deliveryDate ||
                    !deliveryPhotoFile
                ) {
                    message.textContent =
                        'Please complete all required delivery details and attach one delivery photo.';

                    return;
                }

                const checklistAlreadyLoaded =
                    checklistContainer.dataset.loaded ===
                    'true';

                /* =========================================
                   FIRST CONTINUE - BUILD CHECKLIST
                   ========================================= */

                if (!checklistAlreadyLoaded) {

                    const checklistItems = [
                        'Key - Spare Key',
                        'Jack - Tools - Service Manual',
                        'Spare Wheel',
                        '21 day permit',
                        'Vehicle Comprehensive Insurance',
                        'Seats',
                        'Safety Belts',
                        'Window Winders',
                        'Interior Light',
                        'Exterior Lights',
                        'Fan Heater',
                        'Air Conditioner (if applicable)',
                        'Lighter',
                        'Radio (if applicable)',
                        'Scratch Marks',
                        'Dents',
                        'Chips on Window',
                        'Door Handles / Locks',
                        'Fuel Tank Caps',
                        'Tyre Pressure',
                        'Warranty explained',
                        'Service interval explained',
                        'Driver training offered'
                    ];

                    checklistContainer.innerHTML =
                        checklistItems
                            .map(
                                (item, index) => `
                                    <div class="delivery-checklist-row">

                                        <span class="delivery-checklist-number">
                                            ${index + 1}
                                        </span>

                                        <span class="delivery-checklist-label">
                                            ${item}
                                        </span>

                                        <label>
                                            <input
                                                type="radio"
                                                name="deliveryChecklist_${index}"
                                                value="Yes"
                                            />
                                            Yes
                                        </label>

                                        <label>
                                            <input
                                                type="radio"
                                                name="deliveryChecklist_${index}"
                                                value="No"
                                            />
                                            No
                                        </label>
                                        <label>
                                            <input
                                                type="radio"
                                                name="deliveryChecklist_${index}"
                                                value="N.A"
                                            />
                                            N.A
                                        </label>

                                    </div>
                                `
                            )
                            .join('');

                    checklistContainer.dataset.loaded =
                        'true';

                    message.textContent =
                        'Delivery details captured. Please complete the handover checklist.';

                    document
                        .getElementById(
                            'saveDigitalDeliveryNote'
                        )
                        .textContent =
                            'Continue to Signatures';

                    return;
                }

                /* =========================================
                   SECOND CONTINUE - VALIDATE CHECKLIST
                   ========================================= */

                const checklistRows =
                    Array.from(
                        document.querySelectorAll(
                            '.delivery-checklist-row'
                        )
                    );

                const manualChecksheetFile =
                    document.getElementById('manualDeliveryChecksheet')?.files?.[0] || null;

                const incompleteChecklist =
                    checklistRows.some(
                        (row, index) =>
                            !document.querySelector(
                                `input[name="deliveryChecklist_${index}"]:checked`
                            )
                    );

                if (incompleteChecklist && !manualChecksheetFile) {

                    message.textContent =
                        'Please complete every handover checklist item, or attach the completed manual delivery checksheet.';

                    return;
                }
message.textContent = '';

const existingSignatureSection =
    document.getElementById(
        'deliverySignatureSection'
    );

if (!existingSignatureSection) {

    const signatureSection =
        document.createElement('div');

    signatureSection.id =
        'deliverySignatureSection';

    signatureSection.className =
        'delivery-section';

    signatureSection.innerHTML = `
        <h4>
            Delivery Acceptance & Signatures
        </h4>

        <p>
            I confirm that the vehicle and listed items have been inspected
            and accepted at the time of delivery.
        </p>

        <label>
            Customer / Responsible Person
        </label>

        <input
            type="text"
            id="deliveryCustomerSignatureName"
            value="${responsiblePerson}"
            readonly
        />

        <label>
            Customer Signature
        </label>

        <canvas
            id="customerDeliverySignature"
            class="delivery-signature-pad"
            width="700"
            height="180"
        ></canvas>

        <button
            type="button"
            id="clearCustomerDeliverySignature"
            class="secondary-button"
        >
            Clear Customer Signature
        </button>

        <label>
            Sales Person
        </label>

        <input
            type="text"
            id="deliverySalesPersonName"
            value="${pdiUserProfile?.full_name || pdiSession?.user?.email || ''}"
            readonly
        />

        <label>
            Sales Person Signature
        </label>

        <canvas
            id="salesPersonDeliverySignature"
            class="delivery-signature-pad"
            width="700"
            height="180"
        ></canvas>

        <button
            type="button"
            id="clearSalesPersonDeliverySignature"
            class="secondary-button"
        >
            Clear Sales Person Signature
        </button>
    `;

    checklistContainer
        .closest(
            '.delivery-section'
        )
        .insertAdjacentElement(
            'afterend',
            signatureSection
        );

    setupDeliverySignaturePad(
        'customerDeliverySignature',
        'clearCustomerDeliverySignature'
    );

    setupDeliverySignaturePad(
        'salesPersonDeliverySignature',
        'clearSalesPersonDeliverySignature'
    );

    document
        .getElementById(
            'saveDigitalDeliveryNote'
        )
        .textContent =
            'Complete Delivery';

    return;
}
const customerCanvas =
    document.getElementById(
        'customerDeliverySignature'
    );

const salesCanvas =
    document.getElementById(
        'salesPersonDeliverySignature'
    );

const customerSignature =
    customerCanvas.toDataURL();

const salesSignature =
    salesCanvas.toDataURL();

const blankCustomerCanvas =
    document.createElement('canvas');

blankCustomerCanvas.width =
    customerCanvas.width;

blankCustomerCanvas.height =
    customerCanvas.height;

const blankCustomerSignature =
    blankCustomerCanvas.toDataURL();

const blankSalesCanvas =
    document.createElement('canvas');

blankSalesCanvas.width =
    salesCanvas.width;

blankSalesCanvas.height =
    salesCanvas.height;

const blankSalesSignature =
    blankSalesCanvas.toDataURL();

const manualChecksheetAttached =
    Boolean(document.getElementById('manualDeliveryChecksheet')?.files?.[0]);

if (
    customerSignature === blankCustomerSignature ||
    (!manualChecksheetAttached && salesSignature === blankSalesSignature)
) {
    message.textContent =
        manualChecksheetAttached
            ? 'Customer signature is required before completing delivery.'
            : 'Both customer and Sales Person signatures are required before completing delivery.';
    return;
}

message.textContent =
    'Saving delivery...';

const saveButton =
    document.getElementById(
        'saveDigitalDeliveryNote'
    );

saveButton.disabled = true;

try {

    // -----------------------------------------
    // COLLECT DELIVERY DETAILS
    // -----------------------------------------

    const customerName =
        document.getElementById(
            'deliveryCustomerName'
        ).value.trim();

    const responsiblePerson =
        document.getElementById(
            'deliveryResponsiblePerson'
        ).value.trim();

    const contactNumber =
        document.getElementById(
            'deliveryContactNumber'
        ).value.trim();

    const mileage =
        Number(
            document.getElementById(
                'deliveryMileage'
            ).value
        );

    const deliveryDate =
        document.getElementById(
            'deliveryDate'
        ).value;

    const salesPersonName =
        document.getElementById(
            'deliverySalesPersonName'
        ).value.trim();


    // -----------------------------------------
    // COLLECT CHECKLIST
    // -----------------------------------------

    const checklistData =
    checklistRows.map(
        (row, index) => {

            const selected =
                document.querySelector(
                    `input[name="deliveryChecklist_${index}"]:checked`
                );

            const itemLabel =
                row
                    .querySelector(
                        '.delivery-checklist-label'
                    )
                    ?.textContent
                    ?.trim() || '';

            return {
                item:
                    itemLabel,

                result:
                    selected?.value || null
            };
        }
    );


    // -----------------------------------------
    // UPLOAD DELIVERY EVIDENCE
    // -----------------------------------------

    const uploadDeliveryEvidence = async (file, label) => {
        if (!file) return null;
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `pdi-cases/${selectedPdiCaseId}/step-45/${label}-${Date.now()}-${safeName}`;
        const { error } = await supabaseClient.storage
            .from('bodybuilder-photos')
            .upload(path, file, {
                contentType: file.type || 'application/octet-stream',
                upsert: false
            });
        if (error) throw error;
        return path;
    };

    const deliveryPhotoPath = await uploadDeliveryEvidence(
        document.getElementById('deliveryPhoto')?.files?.[0] || null,
        'delivery-photo'
    );

    const manualChecksheetPath = await uploadDeliveryEvidence(
        document.getElementById('manualDeliveryChecksheet')?.files?.[0] || null,
        'manual-checksheet'
    );

    checklistData.push({
        item: 'Delivery Evidence',
        result: 'Captured',
        delivery_photo_path: deliveryPhotoPath,
        manual_checksheet_path: manualChecksheetPath
    });

    // -----------------------------------------
    // SAVE DELIVERY RECEIPT
    // -----------------------------------------

    const {
        data: receiptId,
        error: receiptError
    } =
        await supabaseClient.rpc(
            'save_pdi_delivery_receipt',
            {
                target_step_id:
                    Number(stepRecord.id),

                target_case_id:
                    Number(selectedPdiCaseId),

                new_customer_name:
                    customerName,

                new_responsible_person:
                    responsiblePerson,

                new_contact_number:
                    contactNumber,

                new_mileage:
                    mileage,

                new_delivery_date:
                    deliveryDate,

                new_checklist_json:
                    checklistData,

                new_customer_signature:
                    customerSignature,

                new_sales_person_name:
                    salesPersonName,

                new_sales_person_signature:
                    salesSignature
            }
        );

    if (receiptError) {
        throw receiptError;
    }

    console.log(
        'Delivery receipt saved:',
        receiptId
    );


    // -----------------------------------------
    // COMPLETE STEP 45
    // -----------------------------------------

   const {
    error: stepError
} =
    await supabaseClient
        .rpc(
            'complete_pdi_step',
            {
                target_step_id:
                    stepRecord.id,

                step_comments:
                    'Vehicle delivered to customer. Digital Delivery and Acceptance Receipt completed.'
            }
        );

    if (stepError) {
        throw stepError;
    }


    // -----------------------------------------
    // SUCCESS
    // -----------------------------------------

    message.textContent =
    'Delivery completed successfully.';

modal.remove();

await loadPdiCases();

const stillExists =
    pdiCases.find(
        item =>
            Number(item.id) ===
            Number(selectedPdiCaseId)
    );

if (stillExists) {

    openPdiWorkflow(
        selectedPdiCaseId
    );

} else {

    document
        .getElementById(
            'workflowSection'
        )
        ?.classList
        .add(
            'hidden'
        );
}

} catch (error) {

    console.error(
        'Could not complete delivery:',
        error
    );

    message.textContent =
        error?.message ||
        'Could not complete delivery.';

    saveButton.disabled = false;
}
            }
        );
}
function setupDeliverySignaturePad(
    canvasId,
    clearButtonId
) {

    const canvas =
        document.getElementById(
            canvasId
        );

    const clearButton =
        document.getElementById(
            clearButtonId
        );

    if (!canvas) {
        return;
    }

    const ctx =
        canvas.getContext('2d');

    let drawing = false;

    const getPosition = event => {

        const rect =
            canvas.getBoundingClientRect();

        const source =
            event.touches
                ? event.touches[0]
                : event;

        return {
            x:
                (source.clientX - rect.left) *
                (canvas.width / rect.width),

            y:
                (source.clientY - rect.top) *
                (canvas.height / rect.height)
        };
    };

    const startDrawing = event => {

        event.preventDefault();

        drawing = true;

        const position =
            getPosition(event);

        ctx.beginPath();

        ctx.moveTo(
            position.x,
            position.y
        );
    };

    const draw = event => {

        if (!drawing) {
            return;
        }

        event.preventDefault();

        const position =
            getPosition(event);

        ctx.lineWidth = 2;
        ctx.lineCap = 'round';

        ctx.lineTo(
            position.x,
            position.y
        );

        ctx.stroke();
    };

    const stopDrawing = () => {
        drawing = false;
    };

    canvas.addEventListener(
        'mousedown',
        startDrawing
    );

    canvas.addEventListener(
        'mousemove',
        draw
    );

    canvas.addEventListener(
        'mouseup',
        stopDrawing
    );

    canvas.addEventListener(
        'mouseleave',
        stopDrawing
    );

    canvas.addEventListener(
        'touchstart',
        startDrawing,
        {
            passive: false
        }
    );

    canvas.addEventListener(
        'touchmove',
        draw,
        {
            passive: false
        }
    );

    canvas.addEventListener(
        'touchend',
        stopDrawing
    );

    clearButton
        ?.addEventListener(
            'click',
            () => {

                ctx.clearRect(
                    0,
                    0,
                    canvas.width,
                    canvas.height
                );
            }
        );
}
function openModificationReportedModal(stepRecord) {

    const existingModal =
        document.getElementById(
            'modificationReportedModal'
        );

    if (existingModal) {
        existingModal.remove();
    }

    const modal =
        document.createElement('div');

    modal.id =
        'modificationReportedModal';

    modal.className =
        'pdi-modal-overlay';

    modal.innerHTML = `
        <div class="pdi-modal-card">
            <h3>
                Modifications Reported
            </h3>

            <p>
                Were any modifications made to this vehicle?
            </p>

            <label>
                Modifications
            </label>

            <select id="modificationReportedValue">
                <option value="">
                    Select...
                </option>
                <option value="No">
                    No
                </option>
                <option value="Yes">
                    Yes
                </option>
            </select>

            <div
                id="modificationProofWrap"
                style="display:none;"
            >
                <label>
                    Supporting Documentation
                </label>

                <input
                    type="file"
                    id="modificationProofFile"
                    accept=".pdf,.jpg,.jpeg,.png"
                />

                <small>
                    Proof is required when modifications are reported.
                </small>
            </div>

            <div
                id="modificationReportedMessage"
                class="modal-message"
            ></div>

            <div class="pdi-modal-actions">
                <button
                    type="button"
                    id="cancelModificationReported"
                    class="secondary-button"
                >
                    Cancel
                </button>

                <button
                    type="button"
                    id="saveModificationReported"
                    class="primary-button"
                >
                    Complete Step
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(
        modal
    );

    const select =
        document.getElementById(
            'modificationReportedValue'
        );

    const proofWrap =
        document.getElementById(
            'modificationProofWrap'
        );

    const proofFile =
        document.getElementById(
            'modificationProofFile'
        );

    const message =
        document.getElementById(
            'modificationReportedMessage'
        );

    select.addEventListener(
        'change',
        () => {

            proofWrap.style.display =
                select.value === 'Yes'
                    ? 'block'
                    : 'none';
        }
    );

    document
        .getElementById(
            'cancelModificationReported'
        )
        .addEventListener(
            'click',
            () => {
                modal.remove();
            }
        );
document
    .getElementById(
        'saveModificationReported'
    )
    .addEventListener(
        'click',
        async () => {

            const responseValue =
                select.value;

            if (!responseValue) {
                message.textContent =
                    'Please select Yes or No.';
                return;
            }

            const file =
                proofFile.files[0] || null;

            if (
                responseValue === 'Yes' &&
                !file
            ) {
                message.textContent =
                    'Please attach supporting documentation.';
                return;
            }

            const saveButton =
                document.getElementById(
                    'saveModificationReported'
                );

            saveButton.disabled = true;

            message.textContent =
                'Saving...';

            try {

                let attachmentPath = null;
                let attachmentName = null;

                /* =========================================
                   UPLOAD PROOF IF MODIFICATIONS = YES
                   ========================================= */

                if (
                    responseValue === 'Yes' &&
                    file
                ) {

                    const safeFileName =
                        file.name
                            .replace(
                                /[^a-zA-Z0-9._-]/g,
                                '_'
                            );

                    attachmentName =
                        file.name;

                    attachmentPath =
                        `pdi-cases/${stepRecord.pdi_case_id}/step-43/${Date.now()}-${safeFileName}`;

                    const {
                        error: uploadError
                    } =
                        await supabaseClient
                            .storage
                            .from(
                                'bodybuilder-photos'
                            )
                            .upload(
                                attachmentPath,
                                file,
                                {
                                    contentType:
                                        file.type ||
                                        'application/octet-stream',

                                    upsert: false
                                }
                            );

                    if (uploadError) {
                        throw uploadError;
                    }
                }

                /* =========================================
                   SAVE STEP 43 RESPONSE / EVIDENCE
                   ========================================= */

             const {
    error: updateError
} =
    await supabaseClient
        .rpc(
            'save_pdi_step_response',
            {
                target_step_id:
                    stepRecord.id,

                new_response_value:
                    responseValue,

                new_attachment_url:
                    attachmentPath,

                new_attachment_name:
                    attachmentName,

                new_attachment_required:
                    responseValue === 'Yes'
            }
        );

                if (updateError) {
                    throw updateError;
                }

                /* =========================================
                   COMPLETE STEP THROUGH EXISTING ENGINE
                   ========================================= */

                const completionComment =
                    responseValue === 'Yes'
                        ? 'Modifications reported. Supporting documentation attached.'
                        : 'No modifications reported.';

                const {
                    error: completionError
                } =
                    await supabaseClient
                        .rpc(
                            'complete_pdi_step',
                            {
                                target_step_id:
                                    stepRecord.id,

                                step_comments:
                                    completionComment
                            }
                        );

                if (completionError) {
                    throw completionError;
                }

                /* =========================================
                   CLOSE MODAL + REFRESH WORKFLOW
                   ========================================= */

                modal.remove();

                await loadPdiCases();

                const stillExists =
                    pdiCases.find(
                        item =>
                            Number(item.id) ===
                            Number(selectedPdiCaseId)
                    );

                if (stillExists) {

                    openPdiWorkflow(
                        selectedPdiCaseId
                    );

                } else {

                    document
                        .getElementById(
                            'workflowSection'
                        )
                        ?.classList
                        .add(
                            'hidden'
                        );
                }

            } catch (error) {

                console.error(
                    'Could not complete modifications step:',
                    error
                );

                message.textContent =
                    error?.message ||
                    'Could not save the modifications information.';

                saveButton.disabled = false;
            }
        }
    );
  }   

function openWarrantyRegistrationModal(stepRecord) {

    const existingModal =
        document.getElementById(
            'warrantyRegistrationModal'
        );

    if (existingModal) {
        existingModal.remove();
    }

    const modal =
        document.createElement('div');

    modal.id =
        'warrantyRegistrationModal';

    modal.className =
        'pdi-modal-overlay';

    modal.innerHTML = `
        <div class="pdi-modal-card">

            <h3>
                Warranty Registration
            </h3>

            <p>
                Upload proof that the vehicle warranty has been registered.
            </p>

            <label>
                Warranty Registration Proof
            </label>

            <input
                type="file"
                id="warrantyProofFile"
                accept=".pdf,.jpg,.jpeg,.png"
            />

            <small>
                Proof of warranty registration is required before this step can be completed.
            </small>

            <div
                id="warrantyRegistrationMessage"
                class="modal-message"
            ></div>

            <div class="pdi-modal-actions">

                <button
                    type="button"
                    id="cancelWarrantyRegistration"
                    class="secondary-button"
                >
                    Cancel
                </button>

                <button
                    type="button"
                    id="saveWarrantyRegistration"
                    class="primary-button"
                >
                    Complete Step
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(
        modal
    );

    const proofFile =
        document.getElementById(
            'warrantyProofFile'
        );

    const message =
        document.getElementById(
            'warrantyRegistrationMessage'
        );

    document
        .getElementById(
            'cancelWarrantyRegistration'
        )
        .addEventListener(
            'click',
            () => {
                modal.remove();
            }
        );

    document
        .getElementById(
            'saveWarrantyRegistration'
        )
        .addEventListener(
            'click',
            async () => {

                const file =
                    proofFile.files[0] || null;

                if (!file) {
                    message.textContent =
                        'Please attach proof of warranty registration.';
                    return;
                }

                const saveButton =
                    document.getElementById(
                        'saveWarrantyRegistration'
                    );

                saveButton.disabled = true;
                message.textContent = 'Saving...';

                try {

                    const safeFileName =
                        file.name.replace(
                            /[^a-zA-Z0-9._-]/g,
                            '_'
                        );

                    const attachmentPath =
                        `pdi-cases/${stepRecord.pdi_case_id}/step-44/${Date.now()}-${safeFileName}`;

                    const {
                        error: uploadError
                    } =
                        await supabaseClient
                            .storage
                            .from(
                                'bodybuilder-photos'
                            )
                            .upload(
                                attachmentPath,
                                file,
                                {
                                    contentType:
                                        file.type ||
                                        'application/octet-stream',

                                    upsert: false
                                }
                            );

                    if (uploadError) {
                        throw uploadError;
                    }

                    const {
                        error: updateError
                    } =
                        await supabaseClient
                            .rpc(
                                'save_pdi_step_response',
                                {
                                    target_step_id:
                                        stepRecord.id,

                                    new_response_value:
                                        'Warranty Registered',

                                    new_attachment_url:
                                        attachmentPath,

                                    new_attachment_name:
                                        file.name,

                                    new_attachment_required:
                                        true
                                }
                            );

                    if (updateError) {
                        throw updateError;
                    }

                    const {
                        error: completionError
                    } =
                        await supabaseClient
                            .rpc(
                                'complete_pdi_step',
                                {
                                    target_step_id:
                                        stepRecord.id,

                                    step_comments:
                                        'Warranty registered. Proof of registration attached.'
                                }
                            );

                    if (completionError) {
                        throw completionError;
                    }

                    modal.remove();

                    await loadPdiCases();

                    const stillExists =
                        pdiCases.find(
                            item =>
                                Number(item.id) ===
                                Number(selectedPdiCaseId)
                        );

                    if (stillExists) {

                        openPdiWorkflow(
                            selectedPdiCaseId
                        );

                    } else {

                        document
                            .getElementById(
                                'workflowSection'
                            )
                            ?.classList
                            .add(
                                'hidden'
                            );
                    }

                } catch (error) {

                    console.error(
                        'Could not complete warranty registration step:',
                        error
                    );

                    message.textContent =
                        error?.message ||
                        'Could not save the warranty registration information.';

                    saveButton.disabled = false;
                }
            }
        );
}

document.addEventListener(
    'click',
    async event => {

        const button =
            event.target.closest(
                '.reopen-pdi-step-button'
            );

        if (!button) {
            return;
        }


        const stepId =
            Number(
                button.dataset.stepId
            );


        const reason =
            prompt(
                'Please enter the reason for reversing this completion:'
            );


        if (reason === null) {
            return;
        }


        if (reason.trim().length < 3) {

            alert(
                'Please enter a valid reason.'
            );

            return;
        }


        button.disabled = true;

        button.textContent =
            'Reopening...';


        try {

            const {
                data,
                error
            } =
                await supabaseClient
                    .rpc(
                        'reopen_pdi_step',
                        {
                            target_step_id:
                                stepId,

                            reopen_reason_text:
                                reason.trim()
                        }
                    );


            if (error) {
                throw error;
            }


            console.log(
                'PDI step reopened:',
                data
            );


            await loadPdiCases();


            if (selectedPdiCaseId) {

                await openPdiWorkflow(
                    selectedPdiCaseId
                );
            }


        } catch (error) {

            console.error(
                'Could not reopen PDI step:',
                error
            );


            alert(
                'The completed step could not be reversed. Please check the browser console.'
            );


        } finally {

            button.disabled = false;

            button.textContent =
                'Reverse Completion';
        }
    }
);

/* =========================================================
   OPEN STEP MODAL
========================================================= */

let pdiCompletionAnchor = null;
function openPdiStepModal(stepId) {

  const step =
    selectedPdiSteps.find(
      item =>
        item.id === stepId
    );


  if (!step) {

    console.error(
      'PDI step not found:',
      stepId
    );

    return;
  }


  const anchor = document.querySelector(`[data-workflow-step-id="${Number(stepId)}"]`);
  pdiCompletionAnchor = { id: Number(stepId), top: anchor?.getBoundingClientRect().top, scrollY: window.scrollY };
  selectedPdiStep =
    step;


  document
    .getElementById(
      'modalStepNumber'
    )
    .textContent =
      `Step ${step.step_no}`;


  document
    .getElementById(
      'modalStepTitle'
    )
    .textContent =
      step.activity;


  document
    .getElementById(
      'modalResponsible'
    )
    .textContent =
      step.responsible_role ||
      '-';


  document
    .getElementById(
      'stepComments'
    )
    .value =
      step.comments ||
      '';

  const salesAttachmentWrap =
    document.getElementById('stepSalesAttachmentWrap');

  const salesAttachmentInput =
    document.getElementById('stepSalesAttachment');

  const salesAttachmentPhase =
    [1, 2, 4].includes(Number(step.phase_no));

  salesAttachmentWrap?.classList.toggle('hidden', !salesAttachmentPhase);

  if (salesAttachmentInput) salesAttachmentInput.value = '';


  document
    .getElementById(
      'stepModal'
    )
    ?.classList
    .remove(
      'hidden'
    );
}


/* =========================================================
   CLOSE STEP MODAL
========================================================= */

function closePdiStepModal() {

  selectedPdiStep =
    null;


  document
    .getElementById(
      'stepModal'
    )
    ?.classList
    .add(
      'hidden'
    );


  const comments =
    document.getElementById(
      'stepComments'
    );


  if (comments) {
    comments.value = '';
  }
}


/* =========================================================
   COMPLETE CURRENT STEP
========================================================= */

async function completeSelectedPdiStep() {

  if (pdiStepCompletionInProgress) {
  return;
}



  if (
    !selectedPdiStep ||
    !selectedPdiCaseId ||
    !pdiSession
  ) {

    return;
  }
if (
  !userCanHandlePdiRole(
    selectedPdiStep.responsible_role
  )
) {

  alert(
    `You are not authorised to complete this step.

Responsible role: ${selectedPdiStep.responsible_role}`
  );

  return;
}

  pdiStepCompletionInProgress = true;
  const completedCaseId = selectedPdiCaseId;
  const scrollAnchor = pdiCompletionAnchor;
  const scrollY = scrollAnchor?.scrollY ?? window.scrollY;
  const comments =
    document.getElementById(
      'stepComments'
    )?.value.trim() ||
    '';


  const button =
    document.getElementById(
      'completeStepButton'
    );


  if (button) {

    button.disabled = true;

    button.textContent =
      'Saving...';
  }


  try {

    const completedAt =
      new Date()
        .toISOString();


    const userEmail =
      pdiSession.user.email ||
      'Authenticated User';

const salesAttachmentFile =
  document.getElementById('stepSalesAttachment')?.files?.[0] || null;

if (salesAttachmentFile && [1, 2, 4].includes(Number(selectedPdiStep.phase_no))) {
  const safeFileName = salesAttachmentFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const attachmentPath =
    `pdi-cases/${selectedPdiCaseId}/step-${selectedPdiStep.step_no}/${Date.now()}-${safeFileName}`;

  const { error: uploadError } =
    await supabaseClient.storage
      .from('bodybuilder-photos')
      .upload(attachmentPath, salesAttachmentFile, {
        contentType: salesAttachmentFile.type || 'application/octet-stream',
        upsert: false
      });

  if (uploadError) throw uploadError;

  const { error: evidenceError } =
    await supabaseClient.rpc('save_pdi_step_response', {
      target_step_id: selectedPdiStep.id,
      new_response_value: 'Supporting document attached',
      new_attachment_url: attachmentPath,
      new_attachment_name: salesAttachmentFile.name,
      new_attachment_required: false
    });

  if (evidenceError) throw evidenceError;
}

const {
  data,
  error
} =
  await supabaseClient
    .rpc(
      'complete_pdi_step',
      {
        target_step_id:
          selectedPdiStep.id,

        step_comments:
          comments
      }
    );

if (error) {
  throw error;
}

console.log(
  'PDI step completed securely:',
  data
);
    closePdiStepModal();

    await loadPdiCases();


    const stillExists =
      pdiCases.find(
        item =>
          item.id ===
          completedCaseId
      );


    if (stillExists) {

      await openPdiWorkflow(completedCaseId, { preserveScroll: true });
      const restoreStepPosition = () => {
        const row = document.querySelector(`[data-workflow-step-id="${scrollAnchor?.id}"]`);
        const top = row && Number.isFinite(scrollAnchor?.top)
          ? window.scrollY + row.getBoundingClientRect().top - scrollAnchor.top : scrollY;
        window.scrollTo({ top, behavior: 'instant' });
      };
      restoreStepPosition();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      restoreStepPosition();

    } else {

      document
        .getElementById(
          'workflowSection'
        )
        ?.classList
        .add(
          'hidden'
        );
    }


  } catch (error) {

    console.error(
      'Could not complete PDI step:',
      error
    );


    alert(
      'The workflow step could not be completed. Please check the browser console.'
    );

  } finally {

    pdiStepCompletionInProgress = false;

    if (button) {

      button.disabled = false;

      button.textContent =
        'Complete Step';
    }
  }
}


/* =========================================================
   TEMPORARY ADMIN HISTORICAL CLOSE-OUT
   Remove after the historical backlog has been cleared.
========================================================= */

function updateAdminHistoricalCloseoutButton() {
  const button = document.getElementById('adminHistoricalCloseoutButton');
  if (!button) return;

  const isAdmin =
    pdiUserProfile?.is_active === true &&
    pdiUserProfile?.is_admin === true;

  const hasPendingSteps =
    selectedPdiSteps.some(
      step => !['completed', 'not applicable'].includes(String(step.step_status || '').toLowerCase())
    );

  button.classList.toggle('hidden', !(isAdmin && hasPendingSteps));
}

async function completeHistoricalPdiWorkflow() {
  const button = document.getElementById('adminHistoricalCloseoutButton');

  if (
    pdiUserProfile?.is_active !== true ||
    pdiUserProfile?.is_admin !== true
  ) {
    alert('Administrator access is required.');
    return;
  }

  const selectedCase =
    pdiCases.find(
      item => Number(item.id) === Number(selectedPdiCaseId)
    );

  if (!selectedCase) {
    alert('Please open a vehicle workflow first.');
    return;
  }

  const pendingSteps =
    selectedPdiSteps
      .filter(
        step =>
          step.id &&
          !['completed', 'not applicable'].includes(String(step.step_status || '').toLowerCase())
      )
      .sort((a, b) => Number(a.step_no) - Number(b.step_no));

  if (!pendingSteps.length) {
    alert('This vehicle has no outstanding workflow steps.');
    updateAdminHistoricalCloseoutButton();
    return;
  }

  const vehicleLabel =
    [selectedCase.stock_no, selectedCase.vin]
      .filter(Boolean)
      .join(' · ');

  const confirmed = confirm(
    'ADMINISTRATIVE HISTORICAL CLOSE-OUT\n\n' +
    (vehicleLabel || 'Selected vehicle') + '\n\n' +
    'This will complete all ' + pendingSteps.length +
    ' outstanding workflow step(s) because the vehicle was already delivered before the system was brought up to date.\n\n' +
    'No warranty document, delivery signature or delivery photo will be fabricated. ' +
    'Each outstanding step will receive an administrative historical close-out audit comment.\n\n' +
    'This action is intended only for backlog clean-up and cannot be automatically undone.\n\n' +
    'Continue?'
  );

  if (!confirmed) return;

  const reason = prompt('Enter the reason for historical close-out:');
  if (!reason?.trim()) return;
  try {
    if (button) { button.disabled = true; button.textContent = 'Completing...'; }
    const { data: result, error } = await supabaseClient.rpc('admin_close_historical_pdi', { p_case_id: selectedCase.id, p_reason: reason.trim() });
    if (error) throw error;

    await loadPdiCases();

    const stillExists =
      pdiCases.find(
        item => Number(item.id) === Number(selectedPdiCaseId)
      );

    if (stillExists) {
      await openPdiWorkflow(selectedPdiCaseId);
    } else {
      document.getElementById('workflowSection')?.classList.add('hidden');
    }

    alert(
      'Historical close-out complete. ' +
      result.completed_steps +
      ' outstanding workflow step(s) were administratively completed.'
    );
  } catch (error) {
    console.error('Historical close-out failed:', error);

    await loadPdiWorkflowSteps(selectedPdiCaseId);

    alert(
      'Historical close-out stopped before completion.\n\n' +
      (error?.message || 'Please check the browser console.') +
      '\n\nThe database close-out is atomic; a failed database request does not partially complete steps.'
    );
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = 'Complete All (Historical)';
    }
    updateAdminHistoricalCloseoutButton();
  }
}

document
  .getElementById('adminHistoricalCloseoutButton')
  ?.addEventListener('click', completeHistoricalPdiWorkflow);

/* =========================================================
   MODIFY EXISTING OPEN WORKFLOW FUNCTION
========================================================= */

/*
  This function wraps the summary function
  from Section 2 and then loads the real steps.
*/

const originalOpenPdiWorkflow =
  openPdiWorkflow;


openPdiWorkflow =
  async function(caseId, options = {}) {

    await originalOpenPdiWorkflow(
      caseId, options
    );


    await loadPdiWorkflowSteps(
      caseId
    );
  };


/* =========================================================
   MODAL EVENT LISTENERS
========================================================= */

document
  .getElementById(
    'completeStepButton'
  )
  ?.addEventListener(
    'click',
    completeSelectedPdiStep
  );


document
  .getElementById(
    'cancelStepButton'
  )
  ?.addEventListener(
    'click',
    closePdiStepModal
  );


document
  .getElementById(
    'closeStepModalButton'
  )
  ?.addEventListener(
    'click',
    closePdiStepModal
  );


/* =========================================================
   UTILITIES
========================================================= */

function escapePdiHtml(value) {

  return String(
    value ?? ''
  )
    .replaceAll(
      '&',
      '&amp;'
    )
    .replaceAll(
      '<',
      '&lt;'
    )
    .replaceAll(
      '>',
      '&gt;'
    )
    .replaceAll(
      '"',
      '&quot;'
    )
    .replaceAll(
      "'",
      '&#039;'
    );
}


function formatPdiDateTime(value) {

  if (!value) return '';


  return new Date(
    value
  ).toLocaleString(
    'en-ZA',
    {
      dateStyle: 'medium',
      timeStyle: 'short'
    }
  );
}

/* =========================================================
   SECTION 4
   MY OUTSTANDING ACTIONS
========================================================= */


/* =========================================================
   CHECK WHETHER CURRENT USER CAN HANDLE ROLE
========================================================= */

function userCanHandlePdiRole(
  responsibleRole
) {

  if (!pdiUserProfile) {
    return false;
  }

  if (!pdiUserProfile.is_active) {
    return false;
  }

  if (pdiUserProfile.is_admin) {
    return true;
  }

  const roles =
    pdiUserProfile.roles || [];

  const required =
    String(
      responsibleRole || ''
    )
      .toLowerCase()
      .trim();
const isDriverStep =
    required === 'driver';

const userIsPdiController =
    roles.some(
        role =>
            String(role)
                .toLowerCase()
                .trim() ===
            'pdi controller'
    );

if (
    isDriverStep &&
    userIsPdiController
) {
    return true;
}
  return roles.some(
    role => {

      const userRole =
        String(role)
          .toLowerCase()
          .trim();

      return (
        required.includes(userRole) ||
        userRole.includes(required)
      );
    }
  );
}

/* =========================================================
   RENDER MY OUTSTANDING ACTIONS
========================================================= */

async function renderMyPdiActions() {

  const container =
    document.getElementById(
      'myActionsList'
    );


  if (!container) {
    return;
  }


  /* -------------------------------------------------------
     No cases or no user profile
  ------------------------------------------------------- */

  if (
    !pdiCases.length ||
    !pdiUserProfile
  ) {

    container.innerHTML = `
      <div class="empty-state">
        No outstanding actions assigned to you.
      </div>
    `;

    return;
  }


  /* -------------------------------------------------------
     Only work with active PDI cases
  ------------------------------------------------------- */

  const activeCases =
    pdiCases.filter(
      item =>
        !['Completed','Archived','Deleted'].includes(item.workflow_status) && item.order_status !== 'Awaiting Arrival' && (item.received_at || item.order_status === 'Received' || item.workflow_status === 'In Progress')
    );


  if (!activeCases.length) {

    container.innerHTML = `
      <div class="empty-state">
        No outstanding actions assigned to you.
      </div>
    `;

    return;
  }


  const caseIds =
    activeCases.map(
      item => item.id
    );


  /* -------------------------------------------------------
     Load workflow steps for active cases
  ------------------------------------------------------- */

  const data = [];
  let error = null;
  for (let offset=0; offset<caseIds.length && !error; offset+=100) {
    const ids=caseIds.slice(offset,offset+100);
    for(let from=0;;from+=500){
      const result=await supabaseClient.from('pdi_case_steps')
        .select('id,pdi_case_id,step_no,activity,responsible_role,step_status')
        .in('pdi_case_id',ids).order('id',{ascending:true}).range(from,from+499);
      if(result.error){error=result.error;break;}
      data.push(...(result.data||[]));
      if((result.data||[]).length<500)break;
    }
  }

  if (error) {

    console.error(
      'Could not load My Outstanding Actions:',
      error
    );

    container.innerHTML = `
      <div class="empty-state">
        Could not load outstanding actions.
      </div>
    `;

    return;
  }


  const steps =
    data || [];


  /* -------------------------------------------------------
     Match each case to its CURRENT workflow step
  ------------------------------------------------------- */

  const myActions =
    activeCases
      .map(
        caseRecord => {

          const step =
            steps.find(
              item =>
                String(item.pdi_case_id) === String(caseRecord.id) &&
                item.step_status === 'Pending' &&
                Number(
                  item.step_no
                ) ===
                  Number(
                    caseRecord.current_step
                  )
            );


          if (!step) {
            return null;
          }


          /* Check whether this user's role may action it */

          if (
            !userCanHandlePdiRole(
              step.responsible_role
            )
          ) {

            return null;
          }


          return {
            caseRecord,
            step
          };
        }
      )
      .filter(Boolean);


  /* -------------------------------------------------------
     Nothing currently assigned to this user
  ------------------------------------------------------- */

  if (!myActions.length) {

    container.innerHTML = `
      <div class="empty-state">
        No outstanding actions assigned to you.
      </div>
    `;

    return;
  }


  /* -------------------------------------------------------
     Build action cards
  ------------------------------------------------------- */

const priorityRank = {
    High: 1,
    Medium: 2,
    Low: 3
};

myActions.sort((a, b) => {

    const classificationA =
        a.caseRecord.stock_classification ||
        'Stock';

    const classificationB =
        b.caseRecord.stock_classification ||
        'Stock';

    const priorityA =
        a.caseRecord.commercial_priority ||
        (
            classificationA === 'Sold'
                ? 'High'
                : classificationA === 'Allocated'
                    ? 'Medium'
                    : 'Low'
        );

    const priorityB =
        b.caseRecord.commercial_priority ||
        (
            classificationB === 'Sold'
                ? 'High'
                : classificationB === 'Allocated'
                    ? 'Medium'
                    : 'Low'
        );

    return (
        priorityRank[priorityA] -
        priorityRank[priorityB]
    );
});

  container.innerHTML =
    myActions
      .map(
        item => {

          const vehicle =
            [
              item.caseRecord.make,
              item.caseRecord.model
            ]
              .filter(Boolean)
              .join(' ') ||
            '-';
            const classification =
    item.caseRecord.stock_classification ||
    'Stock';

const priority =
    item.caseRecord.commercial_priority ||
    (
        classification === 'Sold'
            ? 'High'
            : classification === 'Allocated'
                ? 'Medium'
                : 'Low'
    );

const priorityLabel =
    `${classification.toUpperCase()} · ${priority.toUpperCase()}`;

          return `
            <div class="workflow-step current">

              <div class="step-number">
                ${item.step.step_no}
              </div>


              <div class="step-info">

              <strong>
    ${escapePdiHtml(vehicle)}
</strong>

<span class="my-action-priority-badge ${
    priority === 'High'
        ? 'priority-high'
        : priority === 'Medium'
            ? 'priority-medium'
            : 'priority-low'
}">
    ${escapePdiHtml(priorityLabel)}
</span>

<span>
    VIN:
                  ${escapePdiHtml(
                    item.caseRecord.vin ||
                    '-'
                  )}
                </span>


                <span>
                  Step ${item.step.step_no} —
                  ${escapePdiHtml(
                    item.step.activity
                  )}
                </span>

              </div>


              <div class="step-responsible">

                ${escapePdiHtml(
                  item.step.responsible_role ||
                  '-'
                )}

              </div>


              <div>

                <button
                  type="button"
                  class="
                    action-button
                    my-action-open-button
                  "
                  data-case-id="${
                    item.caseRecord.id
                  }"
                >
                  Open
                </button>

              </div>

            </div>
          `;
        }
      )
      .join('');


  /* -------------------------------------------------------
     OPEN BUTTONS
  ------------------------------------------------------- */

  document
    .querySelectorAll(
      '.my-action-open-button'
    )
    .forEach(
      button => {

        button.addEventListener(
          'click',
          () => {

            openPdiWorkflow(
              Number(
                button.dataset.caseId
              )
            );
          }
        );
      }
    );
}

async function renderWorkflowReceivingPhotos(
    photos
) {

    const section =
        document.getElementById(
            'workflowReceivingPhotosSection'
        );

    const grid =
        document.getElementById(
            'workflowReceivingPhotosGrid'
        );

    if (!section || !grid) {
        return;
    }

    grid.innerHTML = '';

    if (!photos || !photos.length) {

        section.classList.add(
            'hidden'
        );

        return;
    }

    const photoLabels = {
        front: 'Front View',
        rear: 'Rear View',
        left: 'Left Side View',
        right: 'Right Side View',
        vin: 'VIN Plate',
         stampedVin: 'Stamped VIN Number',
        engine: 'Engine Plate',
        odometer: 'Odometer'
    };

    for (const photo of photos) {

        try {

            const signedUrl =
                await getReceivingPhotoSignedUrl(
                    photo.storage_path
                );

            if (!signedUrl) {
                continue;
            }

            const card =
                document.createElement(
                    'div'
                );

            card.className =
                'workflow-photo-card';

            const label =
                photoLabels[
                    photo.photo_type
                ] ||
                photo.photo_type;

            const capturedText =
                photo.captured_at
                    ? formatPdiDateTime(
                        photo.captured_at
                    )
                    : '';

            card.innerHTML = `
                <div class="workflow-photo-title">
                    ${escapePdiHtml(label)}
                </div>

                <img
                    src="${signedUrl}"
                    alt="${escapePdiHtml(label)}"
                    class="workflow-photo-image"
                >

                <div class="workflow-photo-meta">
                    ${
                        capturedText
                            ? `
                                <div>
                                    Captured:
                                    ${escapePdiHtml(
                                        capturedText
                                    )}
                                </div>
                            `
                            : ''
                    }

                    ${
                        photo.location_text
                            ? `
                                <div>
                                    ${escapePdiHtml(
                                        photo.location_text
                                    )}
                                </div>
                            `
                            : ''
                    }
                </div>

                <div class="workflow-photo-actions">

                    <button
                        type="button"
                        class="secondary-button workflow-photo-view-button"
                    >
                        View
                    </button>

                    <button
                        type="button"
                        class="secondary-button workflow-photo-download-button"
                    >
                        Download
                    </button>

                </div>
            `;

            const viewButton =
                card.querySelector(
                    '.workflow-photo-view-button'
                );

            const downloadButton =
                card.querySelector(
                    '.workflow-photo-download-button'
                );

            viewButton?.addEventListener(
                'click',
                () => {

                    window.open(
                        signedUrl,
                        '_blank',
                        'noopener'
                    );
                }
            );

            downloadButton?.addEventListener(
                'click',
                async () => {

                    try {

                        const response =
                            await fetch(
                                signedUrl
                            );

                        if (!response.ok) {
                            throw new Error(
                                'Could not download photo.'
                            );
                        }

                        const blob =
                            await response.blob();

                        const objectUrl =
                            URL.createObjectURL(
                                blob
                            );

                        const link =
                            document.createElement(
                                'a'
                            );

                        link.href =
                            objectUrl;

                        link.download =
                            `${photo.photo_type}.jpg`;

                        document.body
                            .appendChild(link);

                        link.click();

                        link.remove();

                        URL.revokeObjectURL(
                            objectUrl
                        );

                    } catch (error) {

                        console.error(
                            'Could not download receiving photo:',
                            error
                        );

                        alert(
                            'The photo could not be downloaded.'
                        );
                    }
                }
            );

            grid.appendChild(
                card
            );

        } catch (error) {

            console.error(
                'Could not display receiving photo:',
                photo,
                error
            );
        }
    }

    if (grid.children.length) {

        section.classList.remove(
            'hidden'
        );

    } else {

        section.classList.add(
            'hidden'
        );
    }
}
document
    .getElementById('exportActiveVehiclesButton')
    ?.addEventListener(
        'click',
        () => {

            if (typeof XLSX === 'undefined') {
                alert(
                    'Excel export library is not loaded.'
                );
                return;
            }

            const activeCases =
    pdiCases.filter(
        item =>
            !['Completed','Archived','Deleted'].includes(item.workflow_status) &&
            !((item.order_status === 'Awaiting Arrival' || item.workflow_status === 'Awaiting Arrival') && !item.received_at && !item.receiving_no)
    );

            if (!activeCases.length) {
                alert(
                    'There are no active vehicles to export.'
                );
                return;
            }

            const rows =
                activeCases.map(
                    item => {

                        const classification =
                            item.stock_classification ||
                            'Stock';

                        const priority =
                            item.commercial_priority ||
                            (
                                classification === 'Sold'
                                    ? 'High'
                                    : classification === 'Allocated'
                                        ? 'Medium'
                                        : 'Low'
                            );

                        return {
                            'Receiving No.':
                                item.receiving_no || '',

                            'Stock No.':
                                item.stock_no || '',

                            'Make':
                                item.make || '',

                            'Model':
                                item.model || '',

                            'VIN':
                                item.vin || '',

                            'Classification':
                                classification,
                            
                            'Allocated Customer':
    (classification === 'Allocated' || classification === 'Sold')
        ? (item.allocated_customer || '')
        : '',

                            'Priority':
                                priority,

                            'Vehicle Location':
                                item.current_location || '',

                            'Current Phase':
                                item.current_phase || '',

                            'Current Step':
                                item.current_step || '',

                            'Workflow Status':
                                item.workflow_status || '',

                            'Received Date':
                                item.received_date || '',

                            'Expected Completion':
                                item.expected_completion_date || ''
                        };
                    }
                );

            const worksheet =
                XLSX.utils.json_to_sheet(rows);

            const workbook =
                XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(
                workbook,
                worksheet,
                'Vehicles In Progress'
            );

            worksheet['!cols'] = [
                { wch: 20 },
                { wch: 14 },
                { wch: 14 },
                { wch: 24 },
                { wch: 24 },
                { wch: 16 },
                { wch: 24 },
                { wch: 12 },
                { wch: 14 },   
                { wch: 14 },
                { wch: 18 },
                { wch: 16 },
                { wch: 20 }
            ];

            const today =
                new Date()
                    .toISOString()
                    .slice(0, 10);

            XLSX.writeFile(
                workbook,
                `PDI_Vehicles_In_Progress_${today}.xlsx`
            );
        }
    );
    document
    .getElementById('exportAwaitingArrivalButton')
    ?.addEventListener(
        'click',
        () => {

            if (typeof XLSX === 'undefined') {
                alert(
                    'Excel export library is not loaded.'
                );
                return;
            }

            const awaitingArrival =
                pdiCases.filter(
                    item =>
                        (item.order_status === 'Awaiting Arrival' || item.workflow_status === 'Awaiting Arrival') && !item.received_at && !item.receiving_no
                );

            if (!awaitingArrival.length) {
                alert(
                    'There are no vehicles currently awaiting arrival.'
                );
                return;
            }

            const rows =
                awaitingArrival.map(
                    item => {

                        const classification =
                            item.stock_classification ||
                            'Stock';

                        const priority =
                            item.commercial_priority ||
                            (
                                classification === 'Sold'
                                    ? 'High'
                                    : classification === 'Allocated'
                                        ? 'Medium'
                                        : 'Low'
                            );

                        return {
                            'OEM / Supplier':
                                item.oem_supplier || '',

                            'Make':
                                item.make || '',

                            'Model':
                                item.model || '',

                            'VIN':
                                item.vin || '',

                            'Stock No.':
                                item.stock_no || '',

                            'Order / PO Reference':
                                item.order_reference || '',

                            'OEM ETA':
                                item.oem_eta || '',

                            'Classification':
                                classification,

                            'Priority':
                                priority,

                            'Order Status':
                                item.order_status || '',

                            'Ordered Date':
                                item.ordered_at
                                    ? new Date(
                                        item.ordered_at
                                    ).toLocaleDateString(
                                        'en-ZA'
                                    )
                                    : ''
                        };
                    }
                );

            const worksheet =
                XLSX.utils.json_to_sheet(rows);

            const workbook =
                XLSX.utils.book_new();

            XLSX.utils.book_append_sheet(
                workbook,
                worksheet,
                'Awaiting Arrival'
            );

            worksheet['!cols'] = [
                { wch: 20 },
                { wch: 14 },
                { wch: 24 },
                { wch: 24 },
                { wch: 14 },
                { wch: 22 },
                { wch: 14 },
                { wch: 16 },
                { wch: 12 },
                { wch: 18 },
                { wch: 16 }
            ];

            const today =
                new Date()
                    .toISOString()
                    .slice(0, 10);

            XLSX.writeFile(
                workbook,
                `PDI_Awaiting_Arrival_${today}.xlsx`
            );
        }
    );
    /* =========================================================
   PRE-ARRIVAL ALLOCATED CUSTOMER
========================================================= */

const preArrivalClassification =
    document.getElementById('preArrivalClassification');

const preArrivalCustomerField =
    document.getElementById('preArrivalCustomerField');

const preArrivalCustomer =
    document.getElementById('preArrivalCustomer');

if (preArrivalClassification && preArrivalCustomerField) {

    preArrivalClassification.addEventListener('change', () => {

        const isAllocated =
            preArrivalClassification.value === 'Allocated';

        if (isAllocated) {
            preArrivalCustomerField.style.display = '';
            preArrivalCustomer.required = true;
        } else {
            preArrivalCustomerField.style.display = 'none';
            preArrivalCustomer.required = false;
            preArrivalCustomer.value = '';
        }

    });

}
