import { Link } from '@inertiajs/react';

export default function NavLink({
    active = false,
    className = '',
    children,
    ...props
}) {
    return (
        <Link
            {...props}
            className={
                'inline-flex items-center px-2 py-1 text-sm font-medium leading-5 transition duration-150 ease-in-out focus:outline-none ' +
                (active
                    ? 'text-indigo-600 border-b-2 border-indigo-500 font-semibold'
                    : 'text-gray-600 hover:text-indigo-600 hover:border-b-2 hover:border-indigo-300') +
                ' ' + className
            }
        >
            {children}
        </Link>
    );
}
