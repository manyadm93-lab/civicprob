import { signInWithPopup, signOut } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  COMPLAINT_STATUSES,
  PROBLEM_CATEGORIES,
  type AuthUser,
  type ComplaintRecord,
  type ComplaintStatus,
  type DepartmentName,
  type FeedbackRecord,
  type NotificationRecord,
  type PriorityLevel,
  type ProblemCategory,
  type PublicStats,
} from '../shared/civic';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';

export interface PublicStatsResponse extends PublicStats {
  sampleIds: Array<{
    complaintId: string;
    category: ProblemCategory;
    status: ComplaintStatus;
    village: string;
  }>;
}

export interface AdminAnalyticsResponse {
  summary: {
    total: number;
    newCount: number;
    pending: number;
    inProgress: number;
    resolved: number;
    highPriority: number;
  };
  byCategory: Array<{ category: ProblemCategory; count: number }>;
  byStatus: Array<{ status: ComplaintStatus; count: number }>;
  monthly: Array<{ label: string; reported: number; resolved: number }>;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function sanitizeStr(value: string, maxLen: number): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function mapDocToComplaint(id: string, data: Record<string, unknown>, feedback?: FeedbackRecord | null): ComplaintRecord {
  return {
    id,
    complaintId: String(data.complaintId || id),
    citizenId: String(data.citizenId || ''),
    citizenName: String(data.citizenName || ''),
    village: String(data.village || ''),
    category: data.category as ProblemCategory,
    description: String(data.description || ''),
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : null,
    address: String(data.address || ''),
    latitude: typeof data.latitude === 'number' ? data.latitude : null,
    longitude: typeof data.longitude === 'number' ? data.longitude : null,
    priority: data.priority as PriorityLevel,
    status: data.status as ComplaintStatus,
    assignedDepartment: data.assignedDepartment as DepartmentName,
    authorityRemarks: String(data.authorityRemarks || ''),
    resolutionDetails: String(data.resolutionDetails || ''),
    isDemo: Boolean(data.isDemo),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
    statusHistory: Array.isArray(data.statusHistory)
      ? (data.statusHistory as ComplaintRecord['statusHistory'])
      : [],
    feedback: feedback ?? null,
  };
}

function buildStatsPayload(complaints: ComplaintRecord[]) {
  const total = complaints.length;
  const reported = complaints.filter((c) => c.status === 'Reported').length;
  const underReview = complaints.filter((c) => c.status === 'Under Review').length;
  const pending = reported + underReview;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const demoCount = complaints.filter((c) => c.isDemo).length;
  const liveCount = complaints.filter((c) => !c.isDemo).length;
  const sampleIds = complaints.slice(0, 4).map((c) => ({
    complaintId: c.complaintId,
    category: c.category,
    status: c.status,
    village: c.village,
  }));

  return {
    total,
    pending,
    underReview,
    inProgress,
    resolved,
    demoCount,
    liveCount,
    sampleIds,
    updatedAt: serverTimestamp(),
  };
}

async function seedDemoComplaintsIfEmpty(): Promise<void> {
  const statsRef = doc(db, 'stats', 'overview');
  try {
    const statsSnap = await getDoc(statsRef);
    if (statsSnap.exists()) return;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'stats/overview');
  }

  const now = Date.now();
  const day = 1000 * 60 * 60 * 24;
  const tsDaysAgo = (days: number) => Timestamp.fromMillis(now - days * day);
  const isoDaysAgo = (days: number) => new Date(now - days * day).toISOString();

  const demoSeeds = [
    {
      complaintId: 'RCC-2026-1001',
      citizenId: 'demo-citizen-1',
      citizenName: 'Ramesh Verma',
      village: 'Rampur',
      category: 'Damaged Roads' as ProblemCategory,
      description:
        'Deep potholes and eroded shoulder along the 300-meter stretch near Rampur Primary School make tractor and bicycle travel unsafe during morning hours.',
      photoUrl: '/src/assets/images/civic_road_repair_1796305564158.jpg',
      address: 'Main Panchayat Link Road, Near Rampur Primary School',
      latitude: 26.8467,
      longitude: 80.9462,
      priority: 'High' as PriorityLevel,
      status: 'Resolved' as ComplaintStatus,
      assignedDepartment: 'Public Works Department' as DepartmentName,
      authorityRemarks: 'Site inspected by Junior Engineer; asphalt resurfacing and stone edging approved.',
      resolutionDetails:
        'Resurfaced 320m road section with compacted bitumen mix and cleared side drainage channel.',
      isDemo: true,
      createdAt: tsDaysAgo(26),
      updatedAt: tsDaysAgo(8),
      statusHistory: [
        { status: 'Reported', note: 'Complaint submitted with photograph and GPS coordinates.', changedAt: isoDaysAgo(26), changedBy: 'Ramesh Verma' },
        { status: 'Under Review', note: 'Assigned to Public Works Department for road inspection.', changedAt: isoDaysAgo(23), changedBy: 'Gram Panchayat Desk' },
        { status: 'In Progress', note: 'Repair crew and bitumen roller deployed at school road.', changedAt: isoDaysAgo(15), changedBy: 'Public Works Department' },
        { status: 'Resolved', note: 'Road resurfacing completed and verified with village committee.', changedAt: isoDaysAgo(8), changedBy: 'Public Works Department' },
      ],
    },
    {
      complaintId: 'RCC-2026-1002',
      citizenId: 'demo-citizen-2',
      citizenName: 'Sunita Devi',
      village: 'Sundarpur',
      category: 'Street Light Problems' as ProblemCategory,
      description:
        'Three solar LED street light poles near the Sundarpur dairy collection center have not switched on for the past week, leaving the crossroads dark after 6 PM.',
      photoUrl: '/src/assets/images/civic_solar_light_1796305563547.jpg',
      address: 'Ward 4 Crossroads, Near Milk Collection Booth, Sundarpur',
      latitude: 26.9124,
      longitude: 81.1023,
      priority: 'High' as PriorityLevel,
      status: 'In Progress' as ComplaintStatus,
      assignedDepartment: 'Electricity Department' as DepartmentName,
      authorityRemarks: 'Battery controller replacement units dispatched to Sundarpur Ward 4.',
      resolutionDetails: '',
      isDemo: true,
      createdAt: tsDaysAgo(14),
      updatedAt: tsDaysAgo(3),
      statusHistory: [
        { status: 'Reported', note: 'Complaint logged for non-working solar street lights.', changedAt: isoDaysAgo(14), changedBy: 'Sunita Devi' },
        { status: 'Under Review', note: 'Forwarded to Electricity Department solar maintenance team.', changedAt: isoDaysAgo(10), changedBy: 'Gram Panchayat Desk' },
        { status: 'In Progress', note: 'Technician checked pole wiring; replacing faulty LiFePO4 batteries.', changedAt: isoDaysAgo(3), changedBy: 'Electricity Department' },
      ],
    },
    {
      complaintId: 'RCC-2026-1003',
      citizenId: 'demo-citizen-3',
      citizenName: 'Mahesh Yadav',
      village: 'Kishanpur',
      category: 'Water Supply Problems' as ProblemCategory,
      description:
        'Public drinking water standpost near the Kishanpur community hall has a leaking main valve causing low pressure and water wastage every morning.',
      photoUrl: '/src/assets/images/civic_water_supply_1796305564774.jpg',
      address: 'Community Water Standpost, Central Chowk, Kishanpur',
      latitude: 26.7821,
      longitude: 80.8944,
      priority: 'Emergency' as PriorityLevel,
      status: 'Resolved' as ComplaintStatus,
      assignedDepartment: 'Water Supply Department' as DepartmentName,
      authorityRemarks: 'Prioritized under emergency drinking water maintenance.',
      resolutionDetails:
        'Replaced damaged 2-inch brass gate valve, sealed feeder joint, and restored full morning supply pressure.',
      isDemo: true,
      createdAt: tsDaysAgo(19),
      updatedAt: tsDaysAgo(5),
      statusHistory: [
        { status: 'Reported', note: 'Emergency water leak reported at central drinking water station.', changedAt: isoDaysAgo(19), changedBy: 'Mahesh Yadav' },
        { status: 'Under Review', note: 'Marked Emergency priority by block supervisor.', changedAt: isoDaysAgo(18), changedBy: 'Gram Panchayat Desk' },
        { status: 'In Progress', note: 'Plumbing team shut down feeder line and installed new valve.', changedAt: isoDaysAgo(12), changedBy: 'Water Supply Department' },
        { status: 'Resolved', note: 'Water supply tested and confirmed leak-free.', changedAt: isoDaysAgo(5), changedBy: 'Water Supply Department' },
      ],
    },
    {
      complaintId: 'RCC-2026-1004',
      citizenId: 'demo-citizen-4',
      citizenName: 'Kavita Patel',
      village: 'Devgarh',
      category: 'Drainage Problems' as ProblemCategory,
      description:
        'Silt and fallen leaves have blocked the roadside storm drain behind the Devgarh health sub-center, causing stagnant water near homes.',
      photoUrl: null,
      address: 'Health Sub-Center Lane, East Ward, Devgarh',
      latitude: 26.8211,
      longitude: 81.0312,
      priority: 'Medium' as PriorityLevel,
      status: 'Under Review' as ComplaintStatus,
      assignedDepartment: 'Rural Development / Panchayat Department' as DepartmentName,
      authorityRemarks: 'Scheduled for Panchayat sanitation & desilting crew inspection this week.',
      resolutionDetails: '',
      isDemo: true,
      createdAt: tsDaysAgo(7),
      updatedAt: tsDaysAgo(4),
      statusHistory: [
        { status: 'Reported', note: 'Blocked drainage channel reported near health center.', changedAt: isoDaysAgo(7), changedBy: 'Kavita Patel' },
        { status: 'Under Review', note: 'Assigned to Rural Development / Panchayat Department.', changedAt: isoDaysAgo(4), changedBy: 'Gram Panchayat Desk' },
      ],
    },
    {
      complaintId: 'RCC-2026-1005',
      citizenId: 'demo-citizen-5',
      citizenName: 'Harishankar Mishra',
      village: 'Nandgaon',
      category: 'Garbage Accumulation' as ProblemCategory,
      description:
        'Weekly market waste bin near the Nandgaon bus shelter is overflowing and requires clearance plus an extra covered bin.',
      photoUrl: null,
      address: 'Weekly Haat Ground, Nandgaon Bus Shelter',
      latitude: 26.8795,
      longitude: 80.9881,
      priority: 'Medium' as PriorityLevel,
      status: 'Reported' as ComplaintStatus,
      assignedDepartment: 'Sanitation Department' as DepartmentName,
      authorityRemarks: '',
      resolutionDetails: '',
      isDemo: true,
      createdAt: tsDaysAgo(2),
      updatedAt: tsDaysAgo(2),
      statusHistory: [
        { status: 'Reported', note: 'Garbage clearance request submitted by resident.', changedAt: isoDaysAgo(2), changedBy: 'Harishankar Mishra' },
      ],
    },
    {
      complaintId: 'RCC-2026-1006',
      citizenId: 'demo-citizen-6',
      citizenName: 'Anita Kumari',
      village: 'Madhavpur',
      category: 'Electricity Problems' as ProblemCategory,
      description:
        'Overhead service cable near the agricultural tubewell transformer is sagging low above the footpath and poses a safety risk.',
      photoUrl: null,
      address: 'North Field Path, Near 25kVA Transformer, Madhavpur',
      latitude: 26.9012,
      longitude: 80.9154,
      priority: 'Emergency' as PriorityLevel,
      status: 'In Progress' as ComplaintStatus,
      assignedDepartment: 'Electricity Department' as DepartmentName,
      authorityRemarks: 'Lineman team dispatched to re-tension overhead conductor and install spacer.',
      resolutionDetails: '',
      isDemo: true,
      createdAt: tsDaysAgo(42),
      updatedAt: tsDaysAgo(1),
      statusHistory: [
        { status: 'Reported', note: 'Safety hazard reported for sagging power line.', changedAt: isoDaysAgo(42), changedBy: 'Anita Kumari' },
        { status: 'Under Review', note: 'Escalated to Electricity Department emergency team.', changedAt: isoDaysAgo(30), changedBy: 'Gram Panchayat Desk' },
        { status: 'In Progress', note: 'Temporary barricade placed; line shutdown scheduled for re-tensioning.', changedAt: isoDaysAgo(1), changedBy: 'Electricity Department' },
      ],
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const item of demoSeeds) {
      batch.set(doc(db, 'complaints', item.complaintId), {
        ...item,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(statsRef, {
      total: 6,
      pending: 2,
      underReview: 1,
      inProgress: 2,
      resolved: 2,
      demoCount: 6,
      liveCount: 0,
      sampleIds: demoSeeds.slice(0, 4).map((c) => ({
        complaintId: c.complaintId,
        category: c.category,
        status: c.status,
        village: c.village,
      })),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'complaints/seed');
  }
}

async function syncStatsOverviewFromFirestore(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, 'complaints'));
    const all = snap.docs.map((d) => mapDocToComplaint(d.id, d.data()));
    await setDoc(doc(db, 'stats', 'overview'), buildStatsPayload(all));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'stats/overview');
  }
}

export const civicApi = {
  // Public home statistics
  async getPublicStats(): Promise<PublicStatsResponse> {
    try {
      const overviewSnap = await getDoc(doc(db, 'stats', 'overview'));
      if (overviewSnap.exists()) {
        const d = overviewSnap.data();
        return {
          total: Number(d.total ?? 0),
          pending: Number(d.pending ?? 0),
          underReview: Number(d.underReview ?? 0),
          inProgress: Number(d.inProgress ?? 0),
          resolved: Number(d.resolved ?? 0),
          demoCount: Number(d.demoCount ?? 0),
          liveCount: Number(d.liveCount ?? 0),
          sampleIds: Array.isArray(d.sampleIds) ? d.sampleIds : [],
        };
      }
    } catch (error) {
      // Fallback gracefully if rules/network reject before seed
      console.warn('Firestore stats/overview fallback:', error);
    }

    // Fallback to preview demo stats before first admin seed
    const fallbackRes = await fetch('/api/public/stats');
    if (fallbackRes.ok) {
      return (await fallbackRes.json()) as PublicStatsResponse;
    }
    return {
      total: 0,
      pending: 0,
      underReview: 0,
      inProgress: 0,
      resolved: 0,
      demoCount: 0,
      liveCount: 0,
      sampleIds: [],
    };
  },

  // Public Complaint Tracking by ID
  async trackComplaint(complaintId: string): Promise<{ complaint: ComplaintRecord }> {
    const targetId = sanitizeStr(complaintId, 32).toUpperCase();
    if (!targetId) {
      throw new Error('Please enter a valid Complaint ID.');
    }

    try {
      const snap = await getDoc(doc(db, 'complaints', targetId));
      if (snap.exists()) {
        let fb: FeedbackRecord | null = null;
        try {
          const fbSnap = await getDoc(doc(db, 'feedback', targetId));
          if (fbSnap.exists()) {
            const fData = fbSnap.data();
            fb = {
              id: fbSnap.id,
              complaintId: String(fData.complaintId),
              citizenId: String(fData.citizenId),
              citizenName: String(fData.citizenName),
              village: String(fData.village),
              rating: Number(fData.rating),
              comment: String(fData.comment),
              createdAt: toIsoString(fData.createdAt),
            };
          }
        } catch {
          // Feedback optional
        }
        return { complaint: mapDocToComplaint(snap.id, snap.data(), fb) };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `complaints/${targetId}`);
    }

    // Read-only fallback for initial demo records prior to first admin seed
    const fallbackRes = await fetch(`/api/complaints/track/${encodeURIComponent(targetId)}`);
    if (fallbackRes.ok) {
      return (await fallbackRes.json()) as { complaint: ComplaintRecord };
    }

    throw new Error(`No complaint found with ID "${targetId}".`);
  },

  // Fetch existing Citizen profile from Firestore for a Firebase Auth user
  async fetchCitizenProfile(uid: string, fallbackEmail: string, fallbackName: string): Promise<AuthUser | null> {
    try {
      const publicSnap = await getDoc(doc(db, 'users', uid));
      if (!publicSnap.exists()) return null;
      const pubData = publicSnap.data();
      let mobile = '';
      let email = fallbackEmail;
      try {
        const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
        if (privSnap.exists()) {
          const privData = privSnap.data();
          mobile = String(privData.mobile || '');
          email = String(privData.email || fallbackEmail);
        }
      } catch {
        // Private contact optional if missing
      }
      return {
        id: uid,
        role: 'citizen',
        fullName: String(pubData.fullName || fallbackName),
        email,
        mobile,
        village: String(pubData.village || ''),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }
  },

  // Google Sign-In for Citizens
  async signInCitizenWithGoogle(): Promise<{
    user: AuthUser | null;
    needsProfileCompletion: boolean;
    firebaseIdentity: { uid: string; email: string; displayName: string };
  }> {
    const result = await signInWithPopup(auth, googleProvider);
    const fbUser = result.user;
    const email = fbUser.email || '';
    const displayName = fbUser.displayName || 'Village Resident';

    const profile = await this.fetchCitizenProfile(fbUser.uid, email, displayName);
    if (!profile) {
      return {
        user: null,
        needsProfileCompletion: true,
        firebaseIdentity: { uid: fbUser.uid, email, displayName },
      };
    }

    return {
      user: profile,
      needsProfileCompletion: false,
      firebaseIdentity: { uid: fbUser.uid, email, displayName },
    };
  },

  // Save Citizen profile to Firestore (Public + Isolated Private Contact)
  async completeCitizenProfile(payload: {
    fullName: string;
    mobile: string;
    village: string;
  }): Promise<AuthUser> {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      throw new Error('Please sign in with Google first.');
    }

    const fullName = sanitizeStr(payload.fullName, 80);
    const mobile = payload.mobile.replace(/[\s\-()+]/g, '').slice(0, 15);
    const village = sanitizeStr(payload.village, 80);
    const email = sanitizeStr(fbUser.email || '', 120);

    if (fullName.length < 2) throw new Error('Please enter your full name.');
    if (!/^[0-9]{10,13}$/.test(mobile)) throw new Error('Please enter a valid 10-digit mobile number.');
    if (village.length < 2) throw new Error('Please enter your village name.');

    try {
      const batch = writeBatch(db);
      const userRef = doc(db, 'users', fbUser.uid);
      const existingSnap = await getDoc(userRef);
      if (existingSnap.exists()) {
        batch.update(userRef, {
          fullName,
          village,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(userRef, {
          uid: fbUser.uid,
          fullName,
          village,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'users', fbUser.uid, 'private', 'contact'), {
        uid: fbUser.uid,
        email,
        mobile,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
    }

    return {
      id: fbUser.uid,
      role: 'citizen',
      fullName,
      email,
      mobile,
      village,
    };
  },

  // Check if current Firebase Auth user is an authorized Admin
  async checkAdminAuthorization(uid: string, email: string | null): Promise<AuthUser | null> {
    const isBootstrapAdmin =
      Boolean(email) && email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      if (adminSnap.exists()) {
        const d = adminSnap.data();
        return {
          id: uid,
          role: 'admin',
          fullName: String(d.fullName || 'District Civic Administrator'),
          email: String(d.email || email || ''),
          roleTitle: String(d.roleTitle || 'Gram Panchayat Officer'),
        };
      }

      if (isBootstrapAdmin && email) {
        const fullName = sanitizeStr(auth.currentUser?.displayName || 'District Civic Administrator', 80);
        await setDoc(doc(db, 'admins', uid), {
          uid,
          fullName,
          email: sanitizeStr(email, 120),
          roleTitle: 'Gram Panchayat & Block Administrator',
          createdAt: serverTimestamp(),
        });
        return {
          id: uid,
          role: 'admin',
          fullName,
          email,
          roleTitle: 'Gram Panchayat & Block Administrator',
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `admins/${uid}`);
    }

    return null;
  },

  // Google Sign-In for Administrators
  async signInAdminWithGoogle(): Promise<AuthUser> {
    const result = await signInWithPopup(auth, googleProvider);
    const fbUser = result.user;
    const adminUser = await this.checkAdminAuthorization(fbUser.uid, fbUser.email);
    if (!adminUser) {
      await signOut(auth);
      throw new Error(
        `Access denied: "${fbUser.email}" is not registered as an Administrator (${BOOTSTRAP_ADMIN_EMAIL}).`,
      );
    }
    await seedDemoComplaintsIfEmpty();
    return adminUser;
  },

  async signOutFirebase(): Promise<void> {
    await signOut(auth);
  },

  // Upload complaint photograph via Express verified upload route
  async uploadPhoto(dataUrl: string): Promise<{ url: string }> {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      throw new Error('Please sign in before uploading a photograph.');
    }
    const idToken = await fbUser.getIdToken();
    const res = await fetch('/api/uploads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ dataUrl }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || 'Unable to upload photograph.');
    }
    return data as { url: string };
  },

  // Submit a new Civic Complaint to Cloud Firestore
  async submitComplaint(payload: {
    citizenName: string;
    mobile: string;
    village: string;
    category: ProblemCategory;
    description: string;
    photoUrl: string | null;
    address: string;
    latitude: number | null;
    longitude: number | null;
    priority: PriorityLevel;
  }): Promise<{ complaint: ComplaintRecord }> {
    const fbUser = auth.currentUser;
    if (!fbUser) {
      throw new Error('Please sign in as a citizen to submit a complaint.');
    }

    const year = new Date().getFullYear();
    const randomSeq = Math.floor(10000 + Math.random() * 89999);
    const complaintId = `RCC-${year}-${randomSeq}`;

    const citizenName = sanitizeStr(payload.citizenName, 80);
    const mobile = payload.mobile.replace(/[\s\-()+]/g, '').slice(0, 15);
    const village = sanitizeStr(payload.village, 80);
    const description = payload.description.trim().slice(0, 1500);
    const address = sanitizeStr(payload.address || `GPS ${payload.latitude}, ${payload.longitude}`, 240);
    const photoUrl = payload.photoUrl ? payload.photoUrl.slice(0, 500) : null;

    const deptMap: Record<ProblemCategory, DepartmentName> = {
      'Damaged Roads': 'Public Works Department',
      'Street Light Problems': 'Electricity Department',
      'Drainage Problems': 'Rural Development / Panchayat Department',
      'Garbage Accumulation': 'Sanitation Department',
      'Water Supply Problems': 'Water Supply Department',
      'Electricity Problems': 'Electricity Department',
      'Sanitation Issues': 'Sanitation Department',
      'Other Civic Problems': 'Rural Development / Panchayat Department',
    };
    const assignedDepartment = deptMap[payload.category];
    const nowIso = new Date().toISOString();
    const statusHistory = [
      {
        status: 'Reported' as ComplaintStatus,
        note: `Complaint registered under ${payload.category} and suggested to ${assignedDepartment}.`,
        changedAt: nowIso,
        changedBy: citizenName,
      },
    ];

    try {
      const statsRef = doc(db, 'stats', 'overview');
      const statsSnap = await getDoc(statsRef);

      const batch = writeBatch(db);
      const complaintRef = doc(db, 'complaints', complaintId);

      batch.set(complaintRef, {
        complaintId,
        citizenId: fbUser.uid,
        citizenName,
        village,
        category: payload.category,
        description,
        photoUrl,
        address,
        latitude: payload.latitude,
        longitude: payload.longitude,
        priority: payload.priority,
        status: 'Reported',
        assignedDepartment,
        authorityRemarks: '',
        resolutionDetails: '',
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        statusHistory,
      });

      batch.set(doc(db, 'complaints', complaintId, 'private', 'contact'), {
        citizenId: fbUser.uid,
        mobile,
      });

      const notifId = `ntf_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
      batch.set(doc(db, 'notifications', notifId), {
        userId: fbUser.uid,
        complaintId,
        title: `Complaint ${complaintId} Submitted`,
        message: `Your ${payload.category} report in ${village} has been logged and suggested to ${assignedDepartment}.`,
        status: 'Reported',
        read: false,
        createdAt: serverTimestamp(),
      });

      if (statsSnap.exists()) {
        batch.update(statsRef, {
          total: increment(1),
          pending: increment(1),
          liveCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(statsRef, {
          total: 1,
          pending: 1,
          underReview: 0,
          inProgress: 0,
          resolved: 0,
          demoCount: 0,
          liveCount: 1,
          sampleIds: [],
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();

      return {
        complaint: {
          id: complaintId,
          complaintId,
          citizenId: fbUser.uid,
          citizenName,
          mobile,
          village,
          category: payload.category,
          description,
          photoUrl,
          address,
          latitude: payload.latitude,
          longitude: payload.longitude,
          priority: payload.priority,
          status: 'Reported',
          assignedDepartment,
          authorityRemarks: '',
          resolutionDetails: '',
          isDemo: false,
          createdAt: nowIso,
          updatedAt: nowIso,
          statusHistory,
          feedback: null,
        },
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `complaints/${complaintId}`);
    }
  },

  // Citizen Dashboard: list own complaints
  async getCitizenComplaints(): Promise<{ complaints: ComplaintRecord[] }> {
    const fbUser = auth.currentUser;
    if (!fbUser) return { complaints: [] };

    try {
      const q = query(collection(db, 'complaints'), where('citizenId', '==', fbUser.uid));
      const [cSnap, fSnap] = await Promise.all([
        getDocs(q),
        getDocs(query(collection(db, 'feedback'), where('citizenId', '==', fbUser.uid))),
      ]);

      const fbMap = new Map<string, FeedbackRecord>();
      fSnap.docs.forEach((d) => {
        const fd = d.data();
        fbMap.set(String(fd.complaintId), {
          id: d.id,
          complaintId: String(fd.complaintId),
          citizenId: String(fd.citizenId),
          citizenName: String(fd.citizenName),
          village: String(fd.village),
          rating: Number(fd.rating),
          comment: String(fd.comment),
          createdAt: toIsoString(fd.createdAt),
        });
      });

      const complaints = cSnap.docs
        .map((d) => mapDocToComplaint(d.id, d.data(), fbMap.get(d.id) || null))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      return { complaints };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'complaints');
    }
  },

  // Citizen Notifications
  async getCitizenNotifications(): Promise<{ notifications: NotificationRecord[] }> {
    const fbUser = auth.currentUser;
    if (!fbUser) return { notifications: [] };

    try {
      const q = query(collection(db, 'notifications'), where('userId', '==', fbUser.uid));
      const snap = await getDocs(q);
      const notifications = snap.docs
        .map((d) => {
          const nd = d.data();
          return {
            id: d.id,
            userId: String(nd.userId),
            complaintId: String(nd.complaintId),
            title: String(nd.title),
            message: String(nd.message),
            status: nd.status as ComplaintStatus,
            read: Boolean(nd.read),
            createdAt: toIsoString(nd.createdAt),
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return { notifications };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  },

  subscribeCitizenNotifications(
    uid: string,
    onData: (items: NotificationRecord[]) => void,
  ): Unsubscribe {
    const q = query(collection(db, 'notifications'), where('userId', '==', uid));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs
          .map((d) => {
            const nd = d.data();
            return {
              id: d.id,
              userId: String(nd.userId),
              complaintId: String(nd.complaintId),
              title: String(nd.title),
              message: String(nd.message),
              status: nd.status as ComplaintStatus,
              read: Boolean(nd.read),
              createdAt: toIsoString(nd.createdAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onData(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      },
    );
  },

  async markNotificationRead(id: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
    }
  },

  async markAllNotificationsRead(): Promise<void> {
    const fbUser = auth.currentUser;
    if (!fbUser) return;
    try {
      const snap = await getDocs(
        query(collection(db, 'notifications'), where('userId', '==', fbUser.uid)),
      );
      const batch = writeBatch(db);
      snap.docs.forEach((d) => {
        if (!d.data().read) {
          batch.update(d.ref, { read: true });
        }
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  },

  // Citizen Feedback on Resolved Complaint
  async submitFeedback(
    complaintId: string,
    payload: { rating: number; comment: string },
  ): Promise<{ feedback: FeedbackRecord }> {
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Please sign in to submit feedback.');

    const rating = Math.round(payload.rating);
    const comment = payload.comment.trim().slice(0, 800);
    if (rating < 1 || rating > 5) throw new Error('Please select a star rating between 1 and 5.');
    if (comment.length < 3) throw new Error('Please enter brief feedback comments.');

    try {
      const compSnap = await getDoc(doc(db, 'complaints', complaintId));
      if (!compSnap.exists()) throw new Error('Complaint not found.');
      const comp = compSnap.data();

      const profileSnap = await getDoc(doc(db, 'users', fbUser.uid));
      const citizenName = sanitizeStr(
        profileSnap.exists() ? String(profileSnap.data().fullName) : fbUser.displayName || 'Citizen',
        80,
      );
      const village = sanitizeStr(String(comp.village || 'Village'), 80);

      await setDoc(doc(db, 'feedback', complaintId), {
        complaintId,
        citizenId: fbUser.uid,
        citizenName,
        village,
        rating,
        comment,
        createdAt: serverTimestamp(),
      });

      return {
        feedback: {
          id: complaintId,
          complaintId,
          citizenId: fbUser.uid,
          citizenName,
          village,
          rating,
          comment,
          createdAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `feedback/${complaintId}`);
    }
  },

  // Admin: list all complaints + feedback + private contacts
  async getAdminComplaints(): Promise<{ complaints: ComplaintRecord[] }> {
    try {
      const [cSnap, fSnap] = await Promise.all([
        getDocs(collection(db, 'complaints')),
        getDocs(collection(db, 'feedback')),
      ]);

      const fbMap = new Map<string, FeedbackRecord>();
      fSnap.docs.forEach((d) => {
        const fd = d.data();
        fbMap.set(String(fd.complaintId), {
          id: d.id,
          complaintId: String(fd.complaintId),
          citizenId: String(fd.citizenId),
          citizenName: String(fd.citizenName),
          village: String(fd.village),
          rating: Number(fd.rating),
          comment: String(fd.comment),
          createdAt: toIsoString(fd.createdAt),
        });
      });

      const complaints = await Promise.all(
        cSnap.docs.map(async (d) => {
          const base = mapDocToComplaint(d.id, d.data(), fbMap.get(d.id) || null);
          if (!base.isDemo) {
            try {
              const contactSnap = await getDoc(doc(db, 'complaints', d.id, 'private', 'contact'));
              if (contactSnap.exists()) {
                base.mobile = String(contactSnap.data().mobile || '');
              }
            } catch {
              // Optional private contact
            }
          }
          return base;
        }),
      );

      complaints.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return { complaints };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'complaints');
    }
  },

  async getAdminAnalytics(): Promise<AdminAnalyticsResponse> {
    const { complaints: all } = await this.getAdminComplaints();
    const total = all.length;
    const newCount = all.filter((c) => c.status === 'Reported').length;
    const underReview = all.filter((c) => c.status === 'Under Review').length;
    const pending = newCount + underReview;
    const inProgress = all.filter((c) => c.status === 'In Progress').length;
    const resolved = all.filter((c) => c.status === 'Resolved').length;
    const highPriority = all.filter(
      (c) => c.priority === 'High' || c.priority === 'Emergency',
    ).length;

    const byCategory = PROBLEM_CATEGORIES.map((category) => ({
      category,
      count: all.filter((c) => c.category === category).length,
    }));

    const byStatus = COMPLAINT_STATUSES.map((status) => ({
      status,
      count: all.filter((c) => c.status === status).length,
    }));

    const monthlyMap = new Map<string, { label: string; reported: number; resolved: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      monthlyMap.set(key, { label, reported: 0, resolved: 0 });
    }
    for (const c of all) {
      const created = new Date(c.createdAt);
      const cKey = `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}`;
      const bucket = monthlyMap.get(cKey);
      if (bucket) {
        bucket.reported += 1;
        if (c.status === 'Resolved') bucket.resolved += 1;
      }
    }

    return {
      summary: { total, newCount, pending, inProgress, resolved, highPriority },
      byCategory,
      byStatus,
      monthly: Array.from(monthlyMap.values()),
    };
  },

  // Admin: update status, assigned department, remarks, resolution details
  async updateAdminComplaint(
    complaintId: string,
    payload: {
      status?: ComplaintStatus;
      assignedDepartment?: DepartmentName;
      priority?: PriorityLevel;
      authorityRemarks?: string;
      resolutionDetails?: string;
    },
  ): Promise<void> {
    const adminName = auth.currentUser?.displayName || 'District Administrator';
    const ref = doc(db, 'complaints', complaintId);

    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Complaint not found.');
      const existingData = snap.data();
      const prevStatus = existingData.status as ComplaintStatus;
      const prevDept = existingData.assignedDepartment as DepartmentName;
      const nextStatus = payload.status || prevStatus;
      const nextDept = payload.assignedDepartment || prevDept;
      const nextPriority = payload.priority || (existingData.priority as PriorityLevel);
      const nextRemarks = (payload.authorityRemarks ?? String(existingData.authorityRemarks || '')).slice(0, 1000);
      const nextResolution = (payload.resolutionDetails ?? String(existingData.resolutionDetails || '')).slice(0, 1200);

      const history = Array.isArray(existingData.statusHistory)
        ? [...existingData.statusHistory]
        : [];
      const noteParts: string[] = [];
      if (nextStatus !== prevStatus) noteParts.push(`Status changed to ${nextStatus}`);
      if (nextDept !== prevDept) noteParts.push(`Assigned to ${nextDept}`);
      if (nextRemarks) noteParts.push(nextRemarks);

      if (noteParts.length > 0 && history.length < 50) {
        history.push({
          status: nextStatus,
          note: noteParts.join(' · '),
          changedAt: new Date().toISOString(),
          changedBy: adminName,
        });
      }

      const batch = writeBatch(db);
      batch.update(ref, {
        status: nextStatus,
        assignedDepartment: nextDept,
        priority: nextPriority,
        authorityRemarks: nextRemarks,
        resolutionDetails: nextResolution,
        statusHistory: history,
        updatedAt: serverTimestamp(),
      });

      if (nextStatus !== prevStatus && !existingData.isDemo) {
        const notifId = `ntf_${Date.now()}_${Math.floor(Math.random() * 9999)}`;
        batch.set(doc(db, 'notifications', notifId), {
          userId: String(existingData.citizenId),
          complaintId,
          title: `Complaint ${complaintId} is now ${nextStatus}`,
          message: nextRemarks
            ? `${nextDept}: ${nextRemarks}`
            : `Your ${existingData.category} complaint has been updated to "${nextStatus}".`,
          status: nextStatus,
          read: false,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      await syncStatsOverviewFromFirestore();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `complaints/${complaintId}`);
    }
  },

  // Admin: delete complaint
  async deleteAdminComplaint(complaintId: string): Promise<{ deletedId: string }> {
    try {
      await deleteDoc(doc(db, 'complaints', complaintId));
      try {
        await deleteDoc(doc(db, 'complaints', complaintId, 'private', 'contact'));
      } catch {
        // Optional private doc
      }
      try {
        await deleteDoc(doc(db, 'feedback', complaintId));
      } catch {
        // Optional feedback doc
      }
      await syncStatsOverviewFromFirestore();
      return { deletedId: complaintId };
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `complaints/${complaintId}`);
    }
  },
};
