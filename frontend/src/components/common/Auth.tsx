import { useSearchParams } from "react-router-dom";
import Login from "../Login";
import Register from "../Register";

const Auth = () => {
    const [searchParams, _] = useSearchParams();
    const auth = searchParams.get('auth') || 'login';
    return (auth === 'login' ? <Login /> : <Register />)
}

export default Auth