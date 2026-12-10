export const canManageSalesSettings = (userdata) =>
    userdata?.user?.super === 1 || userdata?.acls?.includes(150) === true;

export const canAccessSalesAdministration = (userdata) =>
    Boolean(userdata?.user && (
        Number(userdata.user.is_admin) === 1 ||
        Number(userdata.user.super) === 1 ||
        userdata.acls?.some((acl) => Number(acl) === 137)
    ));
