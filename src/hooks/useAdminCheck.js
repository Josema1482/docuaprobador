import { useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function useAdminCheck() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      if (!auth.currentUser) {
        setIsAdmin(false);
        return;
      }
      const docRef = doc(db, 'admins', auth.currentUser.uid);
      const docSnap = await getDoc(docRef);
      setIsAdmin(docSnap.exists());
    };
    checkAdmin();
  }, []);

  return isAdmin;
}
