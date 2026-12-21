import { useSearchParams } from "react-router-dom";
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button, Card, Input } from "./ui";
import AIAssistantAvatar from "@/components/common/AIAsstAvatar";
import { toast } from "sonner";
import { authRegister } from "@/services/apis/api";
import AppConfig from "@/config/config";
import { type RegisterSchema, registerSchema } from "@/utils/schemas/user";


export default function Register() {
  const [_, setSearchParams] = useSearchParams();
  const form = useForm({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            firstName: "",
            lastName: "",
            email: "",
            password: "",
            confirmPassword: ""
        },
    });

  async function onSubmit(data: RegisterSchema) {
    try {
        const payload = {
            ...data,
            first_name: data.firstName,
            last_name: data.lastName
        }
      const res = await authRegister(payload);
      const isSuccess = res?.data?.success;
      if (isSuccess) {
        toast.message("Your account created successfully");
        form.reset();
      }
      if(!isSuccess) {
        toast.error(res?.data?.detail || "Registration failed");
      }
    } catch (error) {
      console.log(error);
    } 
  }

    const switchToLogin = () => {
        setSearchParams((prevParams) => {
            prevParams.set("auth", "login");
            return prevParams;
        });
    }

  return (
    <main className="grid relative bg-black min-h-screen place-items-center">
      <div
        className="absolute inset-0 z-0"
        style={{
          background: "radial-gradient(125% 125% at 50% 90%, #f2f2f2 40%, #2f0c56 60%)",
        }}
      />
      
      <Card className="absolute w-full max-w-md p-7 border-none sm:shadow-2xl overflow-hidden">
        <div className="text-center">
          <div className="mx-auto grid size-18 place-items-center rounded-full bg-purple-100 text-white animate-[rotateX_2s_linear_infinite] transition-all">
            <AIAssistantAvatar className="size-16" />
          </div>
          <h1 className="mt-4 text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Register to {AppConfig.appName} RAG workspace
          </p>
        </div>
        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-7 space-y-4">
            <div className="flex flex-col sm:flex-row space-x-3">
                <Controller
                    name="firstName"
                    control={form.control}
                    render={({ field, fieldState }) => (
                        <>
                            <label className="block text-sm font-medium">
                                First Name
                                <Input
                                {...field}
                                className="mt-2"
                                type="text"
                                required
                                />
                            </label>
                            {/* {fieldState.invalid && (
                                <FieldError errors={[fieldState.error]} />
                            )} */}
                        </>
                    )}
                />

               <Controller
                name="lastName"
                control={form.control}
                render={({ field, fieldState }) => (
                    <>
                        <label className="block text-sm font-medium">
                            Last Name
                            <Input
                            {...field}
                            className="mt-2"
                            type="text"
                            required
                            />
                        </label>
                        {/* {fieldState.invalid && (
                            <FieldError errors={[fieldState.error]} />
                        )} */}
                    </>
                )}
                />
            </div>

            <Controller
                name="email"
                control={form.control}
                render={({ field, fieldState }) => (
                    <>
                        <label className="block text-sm font-medium">
                            Email
                            <Input
                            {...field}
                            className="mt-2"
                            type="email"
                            required
                            />
                        </label>
                        {/* {fieldState.invalid && (
                            <FieldError errors={[fieldState.error]} />
                        )} */}
                    </>
                )}
                />
            
            <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                    <>
                        <label className="block text-sm font-medium">
                            Password
                            <Input
                            {...field}
                            className="mt-2"
                            type="password"
                            required
                            />
                        </label>
                        {/* {fieldState.invalid && (
                            <FieldError errors={[fieldState.error]} />
                        )} */}
                    </>
                )}
                />
            
            <Controller
                name="confirmPassword"
                control={form.control}
                render={({ field, fieldState }) => (
                    <>
                        <label className="block text-sm font-medium">
                           Confirm Password
                            <Input
                            {...field}
                            className="mt-2"
                            type="password"
                            required
                            />
                        </label>
                        {/* {fieldState.invalid && (
                            <FieldError errors={[fieldState.error]} />
                        )} */}
                    </>
                )}
                />
           
          <Button className="w-full mt-4" disabled={!form.formState.isValid || form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Registering..." : "Register"}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          or
          <div className="h-px flex-1 bg-border" />
        </div>

        <Button className="w-full" onClick={switchToLogin}>
            Sign in
        </Button>
      </Card>
    </main>
  );
}
