
import { useEffect, useState } from "react";

import {
    FiUsers,
    FiPlus,
    FiMail,
    FiCopy,
    FiCheckCircle,
    FiClock,
    FiAlertCircle,
    FiX,
    FiRefreshCw,
    FiUser,
    FiCalendar
} from "react-icons/fi";

import API_BASE_URL from "../../services/api";

import "./WarehouseUsers.css";

function WarehouseUsers() {
    const [email, setEmail] = useState("");
    const [invitation, setInvitation] = useState(null);

    const [users, setUsers] = useState([]);
    const [invitations, setInvitations] = useState([]);

    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [copied, setCopied] = useState(false);

    const token = localStorage.getItem("stockflow_token");

    // FETCH WAREHOUSE USERS AND INVITATIONS
    const fetchWarehouseData = async () => {
        try {
            setFetching(true);
            setError("");

            const headers = {
                Authorization: `Bearer ${token}`
            };

            const [usersResponse, invitationsResponse] = await Promise.all([
                fetch(`${API_BASE_URL}/invitations/users`, { headers }),
                fetch(`${API_BASE_URL}/invitations`, { headers })
            ]);

            const usersData = await usersResponse.json();
            const invitationsData = await invitationsResponse.json();

            if (!usersResponse.ok) {
                throw new Error(
                    usersData.message || "Failed to fetch Warehouse users."
                );
            }

            if (!invitationsResponse.ok) {
                throw new Error(
                    invitationsData.message || "Failed to fetch invitations."
                );
            }

            setUsers(usersData.users || []);
            setInvitations(invitationsData.invitations || []);
        } catch (err) {
            setError(err.message || "Unable to fetch Warehouse data.");
        } finally {
            setFetching(false);
        }
    };

    useEffect(() => {
        fetchWarehouseData();
    }, []);

    // CREATE WAREHOUSE INVITATION
    const handleInvite = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");
        setInvitation(null);
        setCopied(false);

        if (!email.trim()) {
            setError("Please enter a Warehouse email address.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_BASE_URL}/invitations`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    email: email.trim().toLowerCase()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Failed to create invitation."
                );
            }

            setInvitation(data.invitation);
            setSuccess(data.message || "Invitation created successfully!");
            setEmail("");

            await fetchWarehouseData();
        } catch (err) {
            setError(
                err.message || "Unable to connect to the server. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    // COPY INVITATION TOKEN
    const copyToken = async () => {
        if (!invitation?.token) return;

        try {
            await navigator.clipboard.writeText(invitation.token);
            setCopied(true);

            setTimeout(() => setCopied(false), 2000);
        } catch {
            setError("Unable to copy the token. Please copy it manually.");
        }
    };

    // COPY REGISTRATION LINK
    const copyRegistrationLink = async () => {
        const registrationLink = `${window.location.origin}/register`;

        try {
            await navigator.clipboard.writeText(registrationLink);
            setCopied(true);

            setTimeout(() => setCopied(false), 2000);
        } catch {
            setError("Unable to copy the registration link.");
        }
    };

    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date).toLocaleString();
    };

    const getStatusClass = (status) => {
        return status.toLowerCase();
    };

    return (
        <div className="warehouse-users-page">

            {/* PAGE HEADER */}
            <div className="warehouse-users-header">
                <div>
                    <h2>Warehouse Users</h2>
                    <p>
                        Invite and manage Warehouse access for your company.
                    </p>
                </div>

                <button
                    type="button"
                    className="warehouse-invite-button"
                    onClick={fetchWarehouseData}
                    disabled={fetching}
                >
                    <FiRefreshCw />
                    {fetching ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {/* INVITATION FORM */}
            <div className="warehouse-invite-card">

                <div className="warehouse-card-heading">
                    <div className="warehouse-heading-icon">
                        <FiUsers />
                    </div>

                    <div>
                        <h3>Invite Warehouse User</h3>
                        <p>
                            Generate a secure invitation for a new Warehouse user.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleInvite} className="warehouse-invite-form">

                    <div className="warehouse-form-group">
                        <label htmlFor="warehouseEmail">
                            Warehouse Email Address
                        </label>

                        <div className="warehouse-input-wrapper">
                            <FiMail />

                            <input
                                id="warehouseEmail"
                                type="email"
                                placeholder="Enter email address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="warehouse-invite-button"
                        disabled={loading}
                    >
                        <FiPlus />
                        {loading ? "Generating..." : "Generate Invitation"}
                    </button>

                </form>

                <div className="warehouse-invite-note">
                    <FiClock />
                    <span>
                        Invitation tokens expire after 24 hours.
                    </span>
                </div>

                {error && (
                    <div className="warehouse-message warehouse-error">
                        <FiAlertCircle />
                        <span>{error}</span>
                    </div>
                )}

                {success && (
                    <div className="warehouse-message warehouse-success">
                        <FiCheckCircle />
                        <span>{success}</span>
                    </div>
                )}

                {/* GENERATED INVITATION */}
                {invitation && (
                    <div className="warehouse-invitation-result">

                        <div className="warehouse-result-heading">
                            <div>
                                <h3>Invitation Generated</h3>
                                <p>
                                    Share the token and registration link with
                                    the invited Warehouse user.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="warehouse-close-button"
                                onClick={() => {
                                    setInvitation(null);
                                    setSuccess("");
                                }}
                                title="Close invitation"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="warehouse-result-detail">
                            <label>Invited Email</label>
                            <strong>{invitation.email}</strong>
                        </div>

                        <div className="warehouse-result-detail">
                            <label>Invitation Token</label>

                            <div className="warehouse-token-row">
                                <code>{invitation.token}</code>

                                <button
                                    type="button"
                                    onClick={copyToken}
                                    className="warehouse-copy-button"
                                >
                                    {copied ? <FiCheckCircle /> : <FiCopy />}
                                    {copied ? "Copied" : "Copy Token"}
                                </button>
                            </div>
                        </div>

                        <div className="warehouse-result-detail">
                            <label>Registration Page</label>

                            <div className="warehouse-token-row">
                                <code>{window.location.origin}/register</code>

                                <button
                                    type="button"
                                    onClick={copyRegistrationLink}
                                    className="warehouse-copy-button"
                                >
                                    <FiCopy />
                                    Copy Link
                                </button>
                            </div>
                        </div>

                        <div className="warehouse-expiry">
                            <FiClock />
                            <span>
                                Expires: {formatDate(invitation.expiresAt)}
                            </span>
                        </div>

                        <p className="warehouse-instruction">
                            The invited user must open the registration page,
                            enter their email address, password, and the
                            invitation token to create their Warehouse account.
                        </p>

                    </div>
                )}

            </div>

            {/* REGISTERED WAREHOUSE USERS */}
            <div className="warehouse-invite-card warehouse-list-card">

                <div className="warehouse-card-heading">
                    <div className="warehouse-heading-icon">
                        <FiUsers />
                    </div>

                    <div>
                        <h3>Registered Warehouse Users</h3>
                        <p>
                            Warehouse employees who have successfully registered.
                        </p>
                    </div>
                </div>

                <div className="warehouse-list-count">
                    Total Warehouse Users: <strong>{users.length}</strong>
                </div>

                {fetching ? (
                    <p className="warehouse-empty">
                        Loading Warehouse users...
                    </p>
                ) : users.length === 0 ? (
                    <p className="warehouse-empty">
                        No Warehouse users have registered yet.
                    </p>
                ) : (
                    <div className="warehouse-table-wrapper">
                        <table className="warehouse-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Registered On</th>
                                </tr>
                            </thead>

                            <tbody>
                                {users.map((user) => (
                                    <tr key={user._id}>
                                        <td>
                                            <span className="warehouse-user-name">
                                                <FiUser />
                                                {user.name}
                                            </span>
                                        </td>

                                        <td>{user.email}</td>
                                        <td>
                                            <span className="warehouse-role">
                                                Warehouse
                                            </span>
                                        </td>
                                        <td>{formatDate(user.createdAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

            </div>

            {/* INVITATION HISTORY */}
            <div className="warehouse-invite-card warehouse-list-card">

                <div className="warehouse-card-heading">
                    <div className="warehouse-heading-icon">
                        <FiMail />
                    </div>

                    <div>
                        <h3>Invitation History</h3>
                        <p>
                            Track the invitations sent to Warehouse employees.
                        </p>
                    </div>
                </div>

                <div className="warehouse-list-count">
                    Total Invitations: <strong>{invitations.length}</strong>
                </div>

                {fetching ? (
                    <p className="warehouse-empty">
                        Loading invitation history...
                    </p>
                ) : invitations.length === 0 ? (
                    <p className="warehouse-empty">
                        No invitations have been created yet.
                    </p>
                ) : (
                    <div className="warehouse-table-wrapper">
                        <table className="warehouse-table">
                            <thead>
                                <tr>
                                    <th>Email</th>
                                    <th>Status</th>
                                    <th>Created On</th>
                                    <th>Expires On</th>
                                </tr>
                            </thead>

                            <tbody>
                                {invitations.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.email}</td>

                                        <td>
                                            <span className={`warehouse-status ${getStatusClass(item.status)}`}>
                                                {item.status === "Pending" && <FiClock />}
                                                {item.status === "Used" && <FiCheckCircle />}
                                                {item.status === "Expired" && <FiAlertCircle />}
                                                {item.status}
                                            </span>
                                        </td>

                                        <td>{formatDate(item.createdAt)}</td>
                                        <td>{formatDate(item.expiresAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

            </div>

        </div>
    );
}

export default WarehouseUsers;
