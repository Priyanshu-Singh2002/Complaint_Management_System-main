import React from 'react';
import { useHistory } from 'react-router-dom';

const CenterPage = () => {
    const history = useHistory();

    return (
        <div className="center-page">
            <h1>Welcome to Graphic era Campus Complaint System</h1>
            <div className="role-buttons">
                <button onClick={() => history.push('/login')}>Login</button>
            </div>
            <div className="role-buttons" style={{ marginTop: '20px' }}>
                <button onClick={() => history.push('/register')}>Signup</button>
            </div>
        </div>
    );
};

export default CenterPage;