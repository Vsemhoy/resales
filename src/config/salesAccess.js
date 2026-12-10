export const canManageSalesSettings = (userdata) =>
    userdata?.user?.super === 1 || userdata?.acls?.includes(150) === true;
