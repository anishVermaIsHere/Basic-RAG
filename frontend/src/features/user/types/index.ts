export type User = {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  initial: string;
  contact: { phone: string; address: string };
  email: string;
};

export type UserRegister = {
  first_name: string;
  last_name: string;
  email: string;
  password: string
};

export type UserLogin = {
  email: string;
  password: string;
};
